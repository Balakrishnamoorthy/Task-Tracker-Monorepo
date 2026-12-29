import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env, validateEnv } from '../config/env.js';
import User from '../models/User.js';
import Task from '../models/Task.js';

const SAMPLE_USERS = [
  {
    name: 'Alex Morgan (Demo)',
    email: 'alex.demo@taskflow.local',
    password: 'DemoPassword123!',
  },
  {
    name: 'Priya Nair (Demo)',
    email: 'priya.demo@taskflow.local',
    password: 'DemoPassword123!',
  },
];

const SAMPLE_TASKS_BY_EMAIL = {
  'alex.demo@taskflow.local': [
    {
      title: 'Finalize Q1 product roadmap',
      description: 'Review engineering estimates and align milestones with stakeholders.',
      status: 'in_progress',
      priority: 'high',
      dueDate: new Date('2027-01-10T00:00:00.000Z'),
    },
    {
      title: 'Audit API error responses',
      description: 'Ensure all REST endpoints return consistent machine-readable error codes.',
      status: 'completed',
      priority: 'medium',
      dueDate: new Date('2027-01-03T00:00:00.000Z'),
    },
    {
      title: 'Prepare sprint demo slides',
      description: 'Summarize completed features, test coverage, and open items.',
      status: 'todo',
      priority: 'low',
      dueDate: new Date('2027-01-15T00:00:00.000Z'),
    },
    {
      title: 'Review MongoDB compound indexes',
      description: 'Verify query plans for owner-scoped status/priority filtering.',
      status: 'todo',
      priority: 'high',
      dueDate: new Date('2027-01-08T00:00:00.000Z'),
    },
    {
      title: 'Update onboarding documentation',
      description: 'Document local setup and environment variable placeholders.',
      status: 'completed',
      priority: 'low',
      dueDate: new Date('2027-01-02T00:00:00.000Z'),
    },
  ],
  'priya.demo@taskflow.local': [
    {
      title: 'Refine mobile dashboard spacing',
      description: 'Check 375px viewport card padding and filter bar wrapping.',
      status: 'completed',
      priority: 'medium',
      dueDate: new Date('2027-01-04T00:00:00.000Z'),
    },
    {
      title: 'Configure CI lint workflow',
      description: 'Add automated checks for pull requests.',
      status: 'todo',
      priority: 'medium',
      dueDate: new Date('2027-01-12T00:00:00.000Z'),
    },
  ],
};

async function runSeed() {
  validateEnv();
  await connectDB(env.MONGODB_URI);

  const sampleEmails = SAMPLE_USERS.map((u) => u.email);

  // Safely reset only sample records belonging to the fictional demo emails
  const existingDemoUsers = await User.find({ email: { $in: sampleEmails } }).select('_id email');
  if (existingDemoUsers.length > 0) {
    const demoIds = existingDemoUsers.map((u) => u._id);
    await Task.deleteMany({ user: { $in: demoIds } });
    await User.deleteMany({ _id: { $in: demoIds } });
  }

  for (const userData of SAMPLE_USERS) {
    const user = await User.create(userData);
    const tasks = (SAMPLE_TASKS_BY_EMAIL[user.email] || []).map((t) => ({
      ...t,
      user: user._id,
    }));
    if (tasks.length > 0) {
      await Task.insertMany(tasks);
    }
    console.log(`Seeded user ${user.email} with ${tasks.length} tasks`);
  }

  await mongoose.disconnect();
  console.log('Sample data seeding complete.');
}

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
