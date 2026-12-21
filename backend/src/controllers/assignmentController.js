import { asyncHandler } from '../utils/asyncHandler.js';
import * as assignmentService from '../services/assignmentService.js';

export const create = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.createAssignment(req.body, req.user.id);
  res.status(201).json({
    success: true,
    message: 'Assignment created successfully.',
    assignment,
  });
});

export const list = asyncHandler(async (req, res) => {
  const assignments = await assignmentService.listAssignmentsForUser(req.user);
  res.status(200).json({ success: true, assignments });
});

export const getOne = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.getAssignmentById(req.params.assignmentId, req.user);
  res.status(200).json({ success: true, assignment });
});

export const update = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.updateAssignment(
    req.params.assignmentId,
    req.body,
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: 'Assignment updated successfully.',
    assignment,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await assignmentService.deleteAssignment(req.params.assignmentId);
  res.status(200).json({ success: true, message: 'Assignment deleted successfully.' });
});
