import { asyncHandler } from '../utils/asyncHandler.js';
import * as submissionService from '../services/submissionService.js';

export const confirm = asyncHandler(async (req, res) => {
  const submission = await submissionService.confirmSubmission(req.body, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Submission confirmed for your group.',
    submission,
  });
});

export const revert = asyncHandler(async (req, res) => {
  const submission = await submissionService.revertSubmission(req.body, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Submission confirmation reverted.',
    submission,
  });
});

export const byAssignment = asyncHandler(async (req, res) => {
  const data = await submissionService.getSubmissionsForAssignment(req.params.assignmentId);
  res.status(200).json({ success: true, ...data });
});

export const myHistory = asyncHandler(async (req, res) => {
  const submissions = await submissionService.getMySubmissions(req.user.id);
  res.status(200).json({ success: true, submissions });
});
