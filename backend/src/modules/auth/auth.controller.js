import { sendSuccess, sendError } from '../../utils/apiResponse.js';
import * as authService from './auth.service.js';
import * as oauthService from './auth.oauth.js';
import * as otpService from './auth.otp.js';
import prisma from '../../config/prisma.js';

export const registerUser = async (req, res) => {
  try {
    const user = await authService.createUser(req.body);

    // Send email verification OTP
    const otpResult = await otpService.requestOtp(user.email, 'REGISTRATION');

    sendSuccess(res, 201, 'Verification code sent to your email. Please verify to activate your account.', {
      email: user.email,
      requiresVerification: true,
      isDemo: Boolean(otpResult?.isDemo),
      testOtp: otpResult?.testOtp,
    });
  } catch (error) {
    if (error.message === 'Email is already registered' || error.statusCode === 409) {
      return sendError(res, 409, error.message);
    }
    if (error.statusCode === 400) {
      return sendError(res, 400, error.message);
    }
    sendError(res, error.statusCode || 500, error.message || 'Registration failed');
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await authService.verifyCredentials(email, password);

    // Password verified! Now require email OTP before issuing authenticated session
    const otpResult = await otpService.requestOtp(user.email, 'LOGIN');

    sendSuccess(res, 200, otpResult?.message || 'One-time verification code sent to your email.', {
      email: user.email,
      requiresOtp: true,
      isDemo: Boolean(otpResult?.isDemo),
      testOtp: otpResult?.testOtp,
    });
  } catch (error) {
    if (error.code === 'EMAIL_NOT_VERIFIED' || error.statusCode === 403) {
      return sendError(res, 403, error.message);
    }
    sendError(res, error.statusCode || 401, error.message);
  }
};

export const googleAuth = async (req, res) => {
  try {
    const { token } = req.body;

    // Verify Google ID token
    const payload = await oauthService.verifyGoogleToken(token);

    // Find or create user securely
    const user = await authService.findOrCreateGoogleUser(payload);

    // Google has cryptographically verified identity and email_verified; issue session cookie
    authService.generateCookieToken(res, user.id);

    const profileIncomplete = !user.name || user.name === 'Traveler' || user.name.includes('@');

    sendSuccess(res, 200, 'Google sign-in successful', {
      user: authService.sanitizeUser(user),
      profileIncomplete,
    });
  } catch (error) {
    if (error.message && error.message.includes('not configured')) {
      return sendError(res, 501, 'Google OAuth is not configured on this server');
    }
    sendError(res, error.statusCode || 401, error.message || 'Google Authentication failed');
  }
};

export const requestOtp = async (req, res) => {
  try {
    const { identifier, purpose = 'LOGIN' } = req.body;
    const result = await otpService.requestOtp(identifier, purpose);

    sendSuccess(res, 200, result?.message || 'OTP sent successfully', {
      isDemo: Boolean(result?.isDemo),
      testOtp: result?.testOtp,
      channel: identifier.includes('@') ? 'EMAIL' : 'SMS',
    });
  } catch (error) {
    sendError(res, error.statusCode || 500, error.message || 'Failed to send OTP');
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { identifier, otp, purpose = 'LOGIN' } = req.body;
    const normalizedIdentifier = identifier.toLowerCase().trim();

    // Verify OTP challenge with bounded attempts and single-use expiry
    await otpService.verifyOtp(normalizedIdentifier, otp, purpose);

    if (purpose === 'REGISTRATION') {
      // Find unverified user and activate
      const user = await prisma.user.findUnique({
        where: { email: normalizedIdentifier },
      });

      if (!user) {
        return sendError(res, 404, 'Registration record not found');
      }

      const verifiedUser = await prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true },
      });

      // Issue authenticated session cookie upon successful verification
      authService.generateCookieToken(res, verifiedUser.id);

      return sendSuccess(res, 200, 'Email verified and logged in successfully', {
        user: authService.sanitizeUser(verifiedUser),
      });
    }

    // LOGIN purpose
    const isEmail = normalizedIdentifier.includes('@');
    let user = await prisma.user.findFirst({
      where: isEmail
        ? { email: normalizedIdentifier }
        : { phone: normalizedIdentifier },
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      user = await prisma.user.create({
        data: {
          name: isEmail ? normalizedIdentifier.split('@')[0] : 'Traveler',
          email: isEmail ? normalizedIdentifier : `mobile_${Date.now()}@smarttrip.local`,
          phone: isEmail ? null : normalizedIdentifier,
          isEmailVerified: isEmail,
          isPhoneVerified: !isEmail,
          role: 'USER',
        },
      });
    }

    if (!user.isActive) {
      return sendError(res, 403, 'User account is deactivated');
    }

    // Determine if user has incomplete profile (missing username or placeholder name)
    const profileIncomplete = !user.username || !user.name || user.name === 'Traveler' || user.name.includes('@');

    // Issue authenticated session cookie only after OTP verification
    authService.generateCookieToken(res, user.id);

    sendSuccess(res, 200, 'OTP verified and logged in successfully', {
      user: authService.sanitizeUser(user),
      isNewUser,
      profileIncomplete,
    });
  } catch (error) {
    sendError(res, error.statusCode || 401, error.message);
  }
};

export const completeProfile = async (req, res) => {
  try {
    const { name, username } = req.body;

    if (!name || !name.trim()) {
      return sendError(res, 400, 'Full name is required');
    }

    let cleanUsername = username ? username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '') : '';
    if (!cleanUsername || cleanUsername.length < 3) {
      // Auto-generate clean username from name if not provided
      const base = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'traveler';
      cleanUsername = `${base}_${Date.now().toString().slice(-4)}`;
    }

    // Check if username is already taken by another user
    let existing = await prisma.user.findFirst({
      where: {
        username: cleanUsername,
        NOT: { id: req.user.id },
      },
    });

    if (existing) {
      if (username) {
        return sendError(res, 409, 'Username is already taken, please choose another.');
      }
      cleanUsername = `${cleanUsername}_${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name.trim(),
        username: cleanUsername,
      },
    });

    sendSuccess(res, 200, 'Profile completed successfully', {
      user: authService.sanitizeUser(updatedUser),
    });
  } catch (error) {
    sendError(res, error.statusCode || 500, error.message || 'Failed to complete profile');
  }
};

export const logoutUser = async (req, res) => {
  authService.clearCookieToken(res);
  sendSuccess(res, 200, 'Logged out successfully');
};

export const getCurrentUser = async (req, res) => {
  // req.user is set by auth middleware
  sendSuccess(res, 200, 'User profile retrieved successfully', {
    user: authService.sanitizeUser(req.user),
  });
};

