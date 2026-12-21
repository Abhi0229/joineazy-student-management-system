import { asyncHandler } from '../utils/asyncHandler.js';
import { sanitizeUser } from '../utils/auth.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const data = await authService.registerStudent(req.body);
  res.status(201).json({
    success: true,
    message: 'Student account registered successfully.',
    ...data,
  });
});

export const registerProfessor = asyncHandler(async (req, res) => {
  const data = await authService.registerProfessor(req.body);
  res.status(201).json({
    success: true,
    message: 'Professor account registered successfully.',
    ...data,
  });
});

export const login = asyncHandler(async (req, res) => {
  const data = await authService.loginUser(req.body);
  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    ...data,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
});
