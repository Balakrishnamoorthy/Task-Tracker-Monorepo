import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  return sendSuccess(res, 201, result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, 200, result);
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, { user: req.user.toJSON() });
});
