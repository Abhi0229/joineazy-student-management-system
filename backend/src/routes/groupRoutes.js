import { Router } from 'express';
import * as groupController from '../controllers/groupController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createGroupSchema,
  groupMemberParamsSchema,
  inviteMemberSchema,
  respondInviteSchema,
  updateGroupSchema,
  uuidParamSchema,
} from '../validators/groupValidators.js';

const router = Router();

router.use(authenticate);

// Student-specific static routes before /:groupId
router.get('/invitations', authorize('student'), groupController.invitations);
router.post('/', authorize('student'), validate(createGroupSchema), groupController.create);

// Shared list/detail (service scopes data by role & membership)
router.get('/', groupController.list);
router.get('/:groupId', validate(uuidParamSchema, 'params'), groupController.getOne);

// Leader-only group updates/deletes
router.patch(
  '/:groupId',
  authorize('student'),
  validate(uuidParamSchema, 'params'),
  validate(updateGroupSchema),
  groupController.update
);
router.delete(
  '/:groupId',
  authorize('student'),
  validate(uuidParamSchema, 'params'),
  groupController.remove
);

// Membership & invitation lifecycle
router.post(
  '/:groupId/members',
  authorize('student'),
  validate(uuidParamSchema, 'params'),
  validate(inviteMemberSchema),
  groupController.invite
);
router.patch(
  '/:groupId/members/respond',
  authorize('student'),
  validate(uuidParamSchema, 'params'),
  validate(respondInviteSchema),
  groupController.respond
);
router.delete(
  '/:groupId/members/:userId',
  authorize('student'),
  validate(groupMemberParamsSchema, 'params'),
  groupController.removeMember
);

export default router;
