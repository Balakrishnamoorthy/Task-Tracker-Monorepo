import { Router } from 'express';
import * as taskController from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from '../validators/taskValidator.js';

const router = Router();

router.use(requireAuth);

// Must come before /:id so "summary" is not matched as a task ID
router.get('/summary', taskController.getSummary);

router.post('/', validate(createTaskSchema), taskController.createTask);
router.get('/', validate(listTasksQuerySchema, 'query'), taskController.listTasks);
router.get('/:id', taskController.getTask);
router.put('/:id', validate(updateTaskSchema), taskController.updateTask);
router.delete('/:id', taskController.deleteTask);

export default router;
