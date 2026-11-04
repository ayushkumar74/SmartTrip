import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { assertNotDisposableEmail } from '../../utils/disposableEmail.js';

export const generateCookieToken = (res, userId) => {
  const token = jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

  res.cookie('jwt', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  });
};

export const clearCookieToken = (res) => {
  res.cookie('jwt', '', {
    httpOnly: true,
    expires: new Date(0),
  });
};

export const createUser = async ({ name, email, password, phone }) => {
  const normalizedEmail = email.toLowerCase().trim();

  // 1. Block disposable email domains
  assertNotDisposableEmail(normalizedEmail);

  // 2. Check for existing user
  const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existingUser) {
    if (existingUser.isEmailVerified) {
      const error = new Error('Email is already registered');
      error.statusCode = 409;
      throw error;
    }

    // Existing user has not verified email yet; allow refreshing credentials and re-verifying
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const updated = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        name,
        passwordHash,
        phone: phone || existingUser.phone,
      },
    });

    return sanitizeUser(updated);
  }

  // 3. Hash password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // 4. Create user with unverified email state
  const user = await prisma.user.create({
    data: {
      name,
      email: normalizedEmail,
      passwordHash,
      phone,
      role: 'USER', // Always default to user, ignore client input
      isEmailVerified: false,
      isActive: true,
    },
  });

  return sanitizeUser(user);
};

export const verifyCredentials = async (email, password) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (!user || !user.isActive || !user.passwordHash) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  if (!user.isEmailVerified) {
    const error = new Error('Email not verified. Please verify your email before logging in.');
    error.statusCode = 403;
    error.code = 'EMAIL_NOT_VERIFIED';
    throw error;
  }

  return user;
};

export const findOrCreateGoogleUser = async (googlePayload) => {
  const { email, name, sub: googleId, email_verified } = googlePayload;

  if (!email_verified) {
    const error = new Error('Google email is not verified');
    error.statusCode = 403;
    throw error;
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Check if a user with this googleId exists
  let user = await prisma.user.findUnique({ where: { googleId } });

  if (!user) {
    // Check if user exists by email
    user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (user) {
      // Link the account safely using googleId
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId,
          isEmailVerified: true,
        },
      });
    } else {
      // Create new user via Google
      user = await prisma.user.create({
        data: {
          name: name || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          googleId,
          isEmailVerified: true,
          role: 'USER',
        },
      });
    }
  }

  if (!user.isActive) {
    const error = new Error('User account is deactivated');
    error.statusCode = 403;
    throw error;
  }

  return user;
};

export const sanitizeUser = (user) => {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
};
