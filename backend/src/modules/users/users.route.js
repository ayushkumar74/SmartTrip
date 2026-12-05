import express from 'express';
import { userController } from './users.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { authLimiter, otpLimiter } from '../../middleware/rateLimiter.js';

const router = express.Router();
router.use(authenticate);

router.get('/profile', userController.getProfileOverview);
router.patch('/profile', userController.updateProfile);
router.post('/email/request-otp', otpLimiter, userController.requestEmailChangeOtp);
router.post('/email/verify-otp', authLimiter, userController.verifyEmailChangeOtp);
router.get('/preferences', userController.getPreferences);
router.patch('/preferences', userController.updatePreferences);
router.get('/search-history', userController.getSearchHistory);

export default router;
