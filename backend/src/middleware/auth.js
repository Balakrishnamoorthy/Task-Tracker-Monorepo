import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import User from '../models/User.js';

/**
 * Verify Authorization: Bearer <token> and attach authenticated user to req.user.
 */
export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is required');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is required');
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub).select('-password');
    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', 'User account no longer exists');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
