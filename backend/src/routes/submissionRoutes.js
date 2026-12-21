import { Router } from 'express';
import * as submissionController from '../controllers/submissionController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  assignmentParamSchema,
  confirmSubmissionSchema,
  revertSubmissionSchema,
} from '../validators/submissionValidators.js';

const router = Router();

router.use(authenticate);

// Student endpoints
router.post(
  '/confirm',
  authorize('student'),
  validate(confirmSubmissionSchema),
  submissionController.confirm
);
router.post(
  '/revert',
  authorize('student'),
  validate(revertSubmissionSchema),
  submissionController.revert
);
router.get('/my', authorize('student'), submissionController.myHistory);

// Admin tracking endpoint (group-wise + student-wise)
router.get(
  '/assignment/:assignmentId',
  authorize('admin'),
  validate(assignmentParamSchema, 'params'),
  submissionController.byAssignment
);

export default router;
