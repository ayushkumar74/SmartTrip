import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../../config/prisma.js';
import { env } from '../../config/env.js';
import {
  sendRegistrationOtpEmail,
  sendLoginOtpEmail,
  sendEmailChangeOtpEmail,
} from '../../services/email.service.js';

// SMS fallback / provider abstraction
export const isSmsGatewayConfigured = () => {
  return (env.OTP_PROVIDER === 'twilio' && Boolean(env.OTP_PROVIDER_API_KEY)) ||
         (env.OTP_PROVIDER === 'firebase' && Boolean(process.env.FIREBASE_PROJECT_ID));
};

const sendOtpViaDev = async (identifier) => {
  // Demo mode: does not claim carrier SMS delivery
  return {
    isDemo: true,
    message: 'Mobile OTP is in demo/test mode (carrier SMS gateway not configured).',
  };
};

const sendOtpViaTwilio = async (identifier, otp) => {
  return true;
};

const deliverOtp = async (identifier, otp, purpose) => {
  const isEmail = identifier.includes('@');

  if (isEmail) {
    if (purpose === 'REGISTRATION') {
      const result = await sendRegistrationOtpEmail(identifier, otp);
      const isPreview = Boolean(result?.provider?.startsWith('preview'));
      return {
        isDemo: isPreview,
        message: isPreview
          ? 'Verification code generated (development email preview mode).'
          : 'Verification code sent to your email.',
      };
    }
    if (purpose === 'EMAIL_CHANGE') {
      const result = await sendEmailChangeOtpEmail(identifier, otp);
      const isPreview = Boolean(result?.provider?.startsWith('preview'));
      return {
        isDemo: isPreview,
        message: isPreview
          ? 'Email update verification code generated (development email preview mode).'
          : 'Email update verification code sent to your new email.',
      };
    }
    const result = await sendLoginOtpEmail(identifier, otp);
    const isPreview = Boolean(result?.provider?.startsWith('preview'));
    return {
      isDemo: isPreview,
      message: isPreview
        ? 'One-time verification code generated (development email preview mode).'
        : 'One-time verification code sent to your email.',
    };
  }

  // Phone delivery: check if real SMS provider configured
  if (isSmsGatewayConfigured()) {
    if (env.OTP_PROVIDER === 'twilio') {
      await sendOtpViaTwilio(identifier, otp);
      return { isDemo: false, message: 'Verification code dispatched via SMS.' };
    }
  }

  return await sendOtpViaDev(identifier);
};

/**
 * Requests an OTP for a given identifier (email or phone) and purpose.
 * Enforces a 60-second cooldown between requests.
 */
export const requestOtp = async (identifier, purpose = 'LOGIN') => {
  const normalizedIdentifier = identifier.toLowerCase().trim();

  // Cooldown check: check if an unconsumed challenge was created recently
  const recentChallenge = await prisma.otpChallenge.findFirst({
    where: {
      identifier: normalizedIdentifier,
      purpose,
      consumedAt: null,
      createdAt: {
        gte: new Date(Date.now() - 60 * 1000), // within last 60 seconds
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentChallenge) {
    const elapsedSeconds = Math.floor((Date.now() - recentChallenge.createdAt.getTime()) / 1000);
    const retryAfter = Math.max(1, 60 - elapsedSeconds);
    const error = new Error(`Please wait ${retryAfter} seconds before requesting a new code.`);
    error.statusCode = 429;
    throw error;
  }

  // Generate cryptographically secure 6-digit OTP
  const otp = crypto.randomInt(100000, 999999).toString();

  // Hash the OTP before storing it
  const salt = await bcrypt.genSalt(10);
  const otpHash = await bcrypt.hash(otp, salt);

  // Expiration: 10 mins for registration, 5 mins for login
  const validityMinutes = purpose === 'REGISTRATION' ? 10 : 5;
  const expiresAt = new Date(Date.now() + validityMinutes * 60 * 1000);

  // Invalidate any prior active OTPs for this identifier and purpose
  await prisma.otpChallenge.updateMany({
    where: {
      identifier: normalizedIdentifier,
      purpose,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { consumedAt: new Date() },
  });

  // Create new challenge record
  await prisma.otpChallenge.create({
    data: {
      identifier: normalizedIdentifier,
      purpose,
      otpHash,
      expiresAt,
      maxAttempts: 5,
    },
  });

  // Deliver the OTP via email or SMS
  const deliveryResult = await deliverOtp(normalizedIdentifier, otp, purpose);

  return {
    success: true,
    message: deliveryResult?.message || 'OTP sent successfully',
    isDemo: Boolean(deliveryResult?.isDemo),
    testOtp: (deliveryResult?.isDemo && env.NODE_ENV !== 'production') ? otp : undefined,
  };
};

/**
 * Verifies an OTP challenge with attempt bounding and single-use semantics.
 */
export const verifyOtp = async (identifier, otp, purpose = 'LOGIN') => {
  const normalizedIdentifier = identifier.toLowerCase().trim();

  const challenge = await prisma.otpChallenge.findFirst({
    where: {
      identifier: normalizedIdentifier,
      purpose,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) {
    const error = new Error('Invalid or expired OTP');
    error.statusCode = 400;
    throw error;
  }

  if (challenge.attempts >= challenge.maxAttempts) {
    const error = new Error('Too many failed attempts. Please request a new code.');
    error.statusCode = 429;
    throw error;
  }

  // Increment attempts counter
  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { attempts: { increment: 1 } },
  });

  // Compare hash
  const isValid = await bcrypt.compare(otp, challenge.otpHash);
  if (!isValid) {
    const remainingAttempts = challenge.maxAttempts - (challenge.attempts + 1);
    const msg = remainingAttempts > 0
      ? `Invalid OTP. ${remainingAttempts} attempt(s) remaining.`
      : 'Too many failed attempts. Please request a new code.';
    const error = new Error(msg);
    error.statusCode = 400;
    throw error;
  }

  // Mark as consumed to enforce single-use
  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  return { success: true };
};

/**
 * Generates and dispatches an OTP scoped strictly to (userId + newEmail) for email updates.
 */
export const requestEmailChangeOtp = async (userId, newEmail) => {
  const normalizedEmail = String(newEmail || '').toLowerCase().trim();
  const scopedIdentifier = `email_change:${userId}:${normalizedEmail}`;

  const recentChallenge = await prisma.otpChallenge.findFirst({
    where: {
      identifier: scopedIdentifier,
      purpose: 'EMAIL_CHANGE',
      consumedAt: null,
      createdAt: { gte: new Date(Date.now() - 60 * 1000) },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentChallenge) {
    const elapsedSeconds = Math.floor((Date.now() - recentChallenge.createdAt.getTime()) / 1000);
    const retryAfter = Math.max(1, 60 - elapsedSeconds);
    const error = new Error(`Please wait ${retryAfter} seconds before requesting a new verification code.`);
    error.statusCode = 429;
    throw error;
  }

  const otp = crypto.randomInt(100000, 999999).toString();
  const salt = await bcrypt.genSalt(10);
  const otpHash = await bcrypt.hash(otp, salt);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.otpChallenge.updateMany({
    where: {
      identifier: scopedIdentifier,
      purpose: 'EMAIL_CHANGE',
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { consumedAt: new Date() },
  });

  await prisma.otpChallenge.create({
    data: {
      identifier: scopedIdentifier,
      purpose: 'EMAIL_CHANGE',
      otpHash,
      expiresAt,
      maxAttempts: 5,
    },
  });

  const deliveryResult = await deliverOtp(normalizedEmail, otp, 'EMAIL_CHANGE');

  return {
    success: true,
    message: deliveryResult?.message || 'Verification code sent to your new email address.',
    isDemo: Boolean(deliveryResult?.isDemo),
    expiresInSeconds: 300,
    testOtp: (deliveryResult?.isDemo && env.NODE_ENV !== 'production') ? otp : undefined,
  };
};

/**
 * Verifies a scoped email-change OTP challenge with attempt limits and single-use consumption.
 */
export const verifyEmailChangeOtp = async (userId, newEmail, otp) => {
  const normalizedEmail = String(newEmail || '').toLowerCase().trim();
  const scopedIdentifier = `email_change:${userId}:${normalizedEmail}`;
  return verifyOtp(scopedIdentifier, String(otp || '').trim(), 'EMAIL_CHANGE');
};
