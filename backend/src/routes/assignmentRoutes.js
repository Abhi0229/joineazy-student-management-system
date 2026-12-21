import { Router } from 'express';
import * as assignmentController from '../controllers/assignmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  assignmentIdParamSchema,
  createAssignmentSchema,
  updateAssignmentSchema,
} from '../validators/assignmentValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', assignmentController.list);
router.get(
  '/:assignmentId',
  validate(assignmentIdParamSchema, 'params'),
  assignmentController.getOne
);

// Admin-only assignment management
router.post(
  '/',
  authorize('admin'),
  validate(createAssignmentSchema),
  assignmentController.create
);
router.patch(
  '/:assignmentId',
  authorize('admin'),
  validate(assignmentIdParamSchema, 'params'),
  validate(updateAssignmentSchema),
  assignmentController.update
);
router.delete(
  '/:assignmentId',
  authorize('admin'),
  validate(assignmentIdParamSchema, 'params'),
  assignmentController.remove
);

export default router;
