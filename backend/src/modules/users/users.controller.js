import { userService } from './users.service.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

const handleError = (res, error) => {
  if (error?.code === 'P2002') {
    return sendError(res, 409, 'Email or username is already in use');
  }
  return sendError(res, error.statusCode || 400, error.message);
};

export const userController = {
  async getProfileOverview(req, res) {
    try {
      const overview = await userService.getProfileOverview(req.user.id);
      return sendSuccess(res, 200, 'Profile overview retrieved successfully', overview);
    } catch (error) {
      return handleError(res, error);
    }
  },

  async getPreferences(req, res) {
    try {
      const preferences = await userService.getPreferences(req.user.id);
      return sendSuccess(res, 200, 'Preferences retrieved successfully', { preferences });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async updatePreferences(req, res) {
    try {
      const preferences = await userService.updatePreferences(req.user.id, req.body);
      return sendSuccess(res, 200, 'Preferences updated successfully', { preferences });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async updateProfile(req, res) {
    try {
      const user = await userService.updateProfile(req.user.id, req.body);
      return sendSuccess(res, 200, 'Profile updated successfully', { user });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async requestEmailChangeOtp(req, res) {
    try {
      const result = await userService.requestEmailChange(req.user.id, req.body?.newEmail);
      return sendSuccess(res, 200, result.message, result);
    } catch (error) {
      return handleError(res, error);
    }
  },

  async verifyEmailChangeOtp(req, res) {
    try {
      const user = await userService.verifyEmailChange(req.user.id, req.body?.newEmail, req.body?.otp);
      return sendSuccess(res, 200, 'Email address verified and updated successfully', { user });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async getSearchHistory(req, res) {
    try {
      const searches = await userService.getSearchHistory(req.user.id);
      return sendSuccess(res, 200, 'Search history retrieved successfully', { searches });
    } catch (error) {
      return handleError(res, error);
    }
  },
};
