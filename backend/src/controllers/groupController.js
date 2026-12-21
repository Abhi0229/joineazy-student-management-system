import { asyncHandler } from '../utils/asyncHandler.js';
import * as groupService from '../services/groupService.js';

export const create = asyncHandler(async (req, res) => {
  const group = await groupService.createGroup({
    ...req.body,
    leaderId: req.user.id,
  });
  res.status(201).json({
    success: true,
    message: 'Group created successfully.',
    group,
  });
});

export const list = asyncHandler(async (req, res) => {
  const groups = await groupService.listGroupsForUser(req.user);
  res.status(200).json({ success: true, groups });
});

export const invitations = asyncHandler(async (req, res) => {
  const list = await groupService.listPendingInvitations(req.user.id);
  res.status(200).json({ success: true, invitations: list });
});

export const getOne = asyncHandler(async (req, res) => {
  const group = await groupService.getGroupById(req.params.groupId, req.user);
  res.status(200).json({ success: true, group });
});

export const update = asyncHandler(async (req, res) => {
  const group = await groupService.updateGroup(req.params.groupId, req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Group updated successfully.',
    group,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await groupService.deleteGroup(req.params.groupId, req.user.id);
  res.status(200).json({ success: true, message: 'Group deleted successfully.' });
});

export const invite = asyncHandler(async (req, res) => {
  const group = await groupService.inviteMember(
    req.params.groupId,
    req.user.id,
    req.body.identifier
  );
  res.status(201).json({
    success: true,
    message: 'Invitation sent successfully.',
    group,
  });
});

export const respond = asyncHandler(async (req, res) => {
  const result = await groupService.respondToInvite(
    req.params.groupId,
    req.user.id,
    req.body.status
  );
  res.status(200).json({
    success: true,
    message:
      result.status === 'accepted'
        ? 'You have joined the group.'
        : 'Invitation declined.',
    ...result,
  });
});

export const removeMember = asyncHandler(async (req, res) => {
  await groupService.removeMember(req.params.groupId, req.params.userId, req.user.id);
  res.status(200).json({ success: true, message: 'Member removed successfully.' });
});
