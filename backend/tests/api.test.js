import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-unit-tests';

const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');
const { connectDB } = await import('../src/config/db.js');
const { default: User } = await import('../src/models/User.js');
const { default: Task } = await import('../src/models/Task.js');

describe('Backend API - Core Middleware & Validation (No DB required)', () => {
  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const res = await request(app).get('/api/unknown');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  it('POST /api/auth/register rejects invalid payload with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.error.details));
    assert.ok(res.body.error.details.length >= 3);
  });

  it('GET /api/tasks rejects missing token with 401', async () => {
    const res = await request(app).get('/api/tasks');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('GET /api/tasks rejects invalid JWT with 401', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('GET /api/tasks rejects expired JWT with 401', async () => {
    const expiredToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString() },
      env.JWT_SECRET,
      { expiresIn: '-10s' }
    );
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.message, 'Token has expired');
  });

  it('POST /api/auth/login rejects invalid payload with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bad-email', password: '' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('User model toJSON strips password and __v', () => {
    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: 'PlainPassword123',
    });
    const serialized = user.toJSON();
    assert.equal(serialized.password, undefined);
    assert.equal(serialized.__v, undefined);
    assert.equal(serialized.email, 'test@example.com');
  });
});

const hasMongoUri = Boolean(env.MONGODB_URI);

describe('Backend API - MongoDB Integration', { skip: !hasMongoUri }, () => {
  const testRunId = Date.now();
  const userAEmail = `qa-user-a-${testRunId}@example.com`;
  const userBEmail = `qa-user-b-${testRunId}@example.com`;
  let tokenA = '';
  let tokenB = '';
  let userAId = '';
  let createdTaskId = '';

  before(async () => {
    await connectDB(env.MONGODB_URI);
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      const users = await User.find({ email: { $in: [userAEmail, userBEmail] } }).select('_id');
      const userIds = users.map((u) => u._id);
      if (userIds.length > 0) {
        await Task.deleteMany({ user: { $in: userIds } });
        await User.deleteMany({ _id: { $in: userIds } });
      }
      await mongoose.disconnect();
    }
  });

  it('registers User A and returns sanitized user + JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'QA User A', email: userAEmail, password: 'Password123!' });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, userAEmail);
    assert.equal(res.body.data.user.password, undefined);
    tokenA = res.body.data.token;
    userAId = res.body.data.user._id;
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'QA User A Dup', email: userAEmail, password: 'Password123!' });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'EMAIL_IN_USE');
  });

  it('rejects invalid login credentials with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: userAEmail, password: 'WrongPassword!' });

    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('logs in User A and fetches /api/auth/me', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: userAEmail, password: 'Password123!' });

    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);
    assert.equal(loginRes.body.data.user.password, undefined);

    const dbUser = await User.findById(userAId).select('+password');
    assert.ok(dbUser.password.startsWith('$2'));
    assert.notEqual(dbUser.password, 'Password123!');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);

    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user._id, userAId);
    assert.equal(meRes.body.data.user.password, undefined);
  });

  it('creates tasks, enforces ownership, and supports search/filter/sort/pagination/summary', async () => {
    // Register User B
    const regB = await request(app)
      .post('/api/auth/register')
      .send({ name: 'QA User B', email: userBEmail, password: 'Password123!' });
    assert.equal(regB.status, 201);
    tokenB = regB.body.data.token;

    // User A creates 3 tasks
    const t1 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Design API schema',
        description: 'Define Mongoose models',
        status: 'todo',
        priority: 'high',
        dueDate: '2026-12-30',
      });
    assert.equal(t1.status, 201);
    createdTaskId = t1.body.data.task._id;

    const t2 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Build frontend dashboard',
        status: 'in_progress',
        priority: 'medium',
        dueDate: '2026-12-31',
      });
    assert.equal(t2.status, 201);

    const t3 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Write unit tests',
        status: 'completed',
        priority: 'low',
        dueDate: '2026-12-29',
      });
    assert.equal(t3.status, 201);

    // Cross-user isolation: User B cannot list, read, update, or delete User A's task
    const bList = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bList.status, 200);
    assert.equal(bList.body.data.tasks.length, 0);
    assert.equal(bList.body.data.pagination.total, 0);

    const bGet = await request(app)
      .get(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bGet.status, 404);

    const bPut = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Hacked' });
    assert.equal(bPut.status, 404);

    const bDel = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bDel.status, 404);

    // Invalid task input & invalid ObjectId
    const badTask = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: '', status: 'invalid_status' });
    assert.equal(badTask.status, 400);
    assert.equal(badTask.body.error.code, 'VALIDATION_ERROR');

    const badId = await request(app)
      .get('/api/tasks/not-a-valid-object-id')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(badId.status, 400);
    assert.equal(badId.body.error.code, 'INVALID_ID');

    // Sorting asc/desc by dueDate + Multi-page pagination (3 tasks, limit=2)
    const page1Asc = await request(app)
      .get('/api/tasks?sortBy=dueDate&sortOrder=asc&page=1&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(page1Asc.status, 200);
    assert.equal(page1Asc.body.data.tasks.length, 2);
    assert.equal(page1Asc.body.data.pagination.total, 3);
    assert.equal(page1Asc.body.data.pagination.totalPages, 2);
    assert.equal(page1Asc.body.data.tasks[0].title, 'Write unit tests'); // 2026-12-29

    const page2Asc = await request(app)
      .get('/api/tasks?sortBy=dueDate&sortOrder=asc&page=2&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(page2Asc.status, 200);
    assert.equal(page2Asc.body.data.tasks.length, 1);
    assert.equal(page2Asc.body.data.tasks[0].title, 'Build frontend dashboard'); // 2026-12-31

    const sortDesc = await request(app)
      .get('/api/tasks?sortBy=dueDate&sortOrder=desc&page=1&limit=3')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(sortDesc.status, 200);
    assert.equal(sortDesc.body.data.tasks[0].title, 'Build frontend dashboard');

    // Search + Filter + Sort + Pagination
    const listRes = await request(app)
      .get('/api/tasks?search=API&status=todo&priority=high&sortBy=dueDate&sortOrder=asc&page=1&limit=5')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.tasks.length, 1);
    assert.equal(listRes.body.data.pagination.total, 1);
    assert.equal(listRes.body.data.pagination.totalPages, 1);

    // Summary aggregation
    const summaryRes = await request(app)
      .get('/api/tasks/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(summaryRes.status, 200);
    assert.deepEqual(summaryRes.body.data.summary, {
      total: 3,
      todo: 1,
      in_progress: 1,
      completed: 1,
    });

    // Update task
    const updateRes = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.task.status, 'completed');

    // Delete task
    const delRes = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delRes.status, 200);
  });
});
