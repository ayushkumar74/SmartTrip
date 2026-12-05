import prisma from '../../config/prisma.js';
import { assertNotDisposableEmail } from '../../utils/disposableEmail.js';
import { requestEmailChangeOtp, verifyEmailChangeOtp } from '../auth/auth.otp.js';
import { createNotification } from '../notifications/notifications.service.js';

const USER_SAFE_SELECT = {
  id: true,
  name: true,
  username: true,
  email: true,
  phone: true,
  role: true,
  isEmailVerified: true,
  isPhoneVerified: true,
  googleId: true,
  createdAt: true,
  updatedAt: true,
};

const validateEmailAddress = (rawEmail) => {
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
    const err = new Error('New email address is required');
    err.statusCode = 400;
    throw err;
  }
  const normalized = rawEmail.toLowerCase().trim();
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
    const err = new Error('Please enter a valid email address');
    err.statusCode = 400;
    throw err;
  }
  assertNotDisposableEmail(normalized);
  return normalized;
};

const computeProfileCompletion = (user, preferences) => {
  const checks = [
    Boolean(user?.name && user.name.trim().length >= 2),
    Boolean(user?.username),
    Boolean(user?.email && user?.isEmailVerified),
    Boolean(user?.phone),
    Boolean((preferences?.travelStyles?.length || 0) > 0 || preferences?.budgetLevel),
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  return {
    percentage: score,
    completedSteps: checks.filter(Boolean).length,
    totalSteps: checks.length,
  };
};

const preferenceData = (data = {}) => {
  const allowed = {};
  if (data.travelStyles !== undefined) {
    if (!Array.isArray(data.travelStyles) || data.travelStyles.some((style) => typeof style !== 'string' || !style.trim())) {
      throw new Error('travelStyles must be an array of non-empty strings');
    }
    allowed.travelStyles = [...new Set(data.travelStyles.map((style) => style.trim()))].slice(0, 20);
  }
  if (data.budgetLevel !== undefined) {
    if (data.budgetLevel !== null && (typeof data.budgetLevel !== 'string' || !data.budgetLevel.trim())) {
      throw new Error('budgetLevel must be a non-empty string or null');
    }
    allowed.budgetLevel = data.budgetLevel?.trim() || null;
  }
  const booleanPreferenceKeys = ['bookingNotifications', 'paymentNotifications', 'tripNotifications'];
  for (const key of booleanPreferenceKeys) {
    if (data[key] !== undefined) {
      if (typeof data[key] !== 'boolean') {
        throw new Error(`${key} must be a boolean`);
      }
      allowed[key] = data[key];
    }
  }
  return allowed;
};

export const userService = {
  async getPreferences(userId) {
    return prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        travelStyles: [],
        bookingNotifications: true,
        paymentNotifications: true,
        tripNotifications: true,
      },
    });
  },

  async updatePreferences(userId, data) {
    const update = preferenceData(data);
    if (Object.keys(update).length === 0) throw new Error('No supported preference fields provided');
    return prisma.userPreference.upsert({
      where: { userId },
      update,
      create: {
        userId,
        travelStyles: [],
        bookingNotifications: true,
        paymentNotifications: true,
        tripNotifications: true,
        ...update,
      },
    });
  },

  async getProfileOverview(userId) {
    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_SAFE_SELECT,
        passwordHash: true,
        isActive: true,
      },
    });
    if (!userRecord || !userRecord.isActive) {
      const err = new Error('User account not found or deactivated');
      err.statusCode = 404;
      throw err;
    }

    const { passwordHash, ...safeUser } = userRecord;
    const enrichedUser = {
      ...safeUser,
      hasPassword: Boolean(passwordHash),
      hasGoogle: Boolean(userRecord.googleId),
    };

    const [preferences, bookings, unreadNotificationsCount, recentNotifications, totalBookingsCount] = await Promise.all([
      this.getPreferences(userId),
      prisma.booking.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          flightBooking: true,
          hotelBooking: true,
          packageBooking: true,
          passengers: true,
          payments: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              amount: true,
              currency: true,
              status: true,
              paymentProvider: true,
              refundStatus: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          cancellations: true,
        },
      }),
      prisma.notification.count({ where: { userId, isRead: false } }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.booking.count({ where: { userId } }),
    ]);

    const travellerMap = new Map();
    const recentPayments = [];

    for (const b of bookings) {
      for (const p of b.passengers || []) {
        const key = `${p.firstName?.toLowerCase()}_${p.lastName?.toLowerCase()}_${p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().slice(0, 10) : ''}`;
        if (!travellerMap.has(key)) {
          travellerMap.set(key, {
            id: p.id,
            title: p.title,
            firstName: p.firstName,
            middleName: p.middleName,
            lastName: p.lastName,
            dateOfBirth: p.dateOfBirth,
            gender: p.gender,
            nationality: p.nationality,
            email: p.email,
            mobile: p.mobile,
          });
        }
      }
      for (const pay of b.payments || []) {
        recentPayments.push({
          ...pay,
          bookingId: b.id,
          bookingReference: b.bookingReference,
          bookingType: b.type,
        });
      }
    }

    recentPayments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      user: enrichedUser,
      preferences,
      profileCompletion: computeProfileCompletion(enrichedUser, preferences),
      savedTravellers: Array.from(travellerMap.values()).slice(0, 10),
      recentBookings: bookings,
      recentPayments: recentPayments.slice(0, 10),
      recentNotifications,
      stats: {
        totalBookings: totalBookingsCount,
        confirmedBookings: bookings.filter((b) => b.status === 'CONFIRMED').length,
        unreadNotifications: unreadNotificationsCount,
        savedTravellersCount: travellerMap.size,
      },
    };
  },

  async updateProfile(userId, data) {
    if (data.email !== undefined) {
      const err = new Error('Email cannot be changed directly. Verify your new email via OTP.');
      err.statusCode = 400;
      throw err;
    }

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, phone: true, username: true },
    });
    if (!existing) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    const { name, phone, username } = data;
    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        const err = new Error('Name must be at least 2 characters');
        err.statusCode = 400;
        throw err;
      }
      updateData.name = name.trim().slice(0, 80);
    }

    if (username !== undefined) {
      if (username === null || username === '') {
        updateData.username = null;
      } else {
        if (typeof username !== 'string') throw new Error('Username must be a string');
        const cleanedUsername = username.toLowerCase().trim();
        if (!/^[a-z0-9_.-]{3,30}$/.test(cleanedUsername)) {
          const err = new Error('Username must be 3-30 characters (letters, numbers, _, ., -)');
          err.statusCode = 400;
          throw err;
        }
        const conflict = await prisma.user.findFirst({
          where: { username: cleanedUsername, NOT: { id: userId } },
          select: { id: true },
        });
        if (conflict) {
          const err = new Error('Username is already taken');
          err.statusCode = 409;
          throw err;
        }
        updateData.username = cleanedUsername;
      }
    }

    if (phone !== undefined) {
      if (phone !== null && typeof phone !== 'string') throw new Error('Phone must be a valid string or null');
      const normalizedPhone = phone === null || phone.trim() === '' ? null : phone.trim();
      if (normalizedPhone !== null) {
        const compact = normalizedPhone.replace(/[\s()-]/g, '');
        const local = compact.startsWith('+91')
          ? compact.slice(3)
          : compact.startsWith('91') && compact.length === 12
            ? compact.slice(2)
            : compact;
        if (!/^[6-9]\d{9}$/.test(local) && !/^\+[1-9]\d{7,14}$/.test(compact)) {
          const err = new Error('Please enter a valid mobile number');
          err.statusCode = 400;
          throw err;
        }
      }
      updateData.phone = normalizedPhone;
      if (normalizedPhone !== existing.phone) {
        updateData.isPhoneVerified = false;
      }
    }

    if (Object.keys(updateData).length === 0) throw new Error('No supported profile fields provided');

    return prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: USER_SAFE_SELECT,
    });
  },

  async requestEmailChange(userId, rawNewEmail) {
    const newEmail = validateEmailAddress(rawNewEmail);

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isActive: true },
    });
    if (!currentUser || !currentUser.isActive) {
      const err = new Error('Account not found or inactive');
      err.statusCode = 404;
      throw err;
    }

    if (currentUser.email.toLowerCase() === newEmail) {
      const err = new Error('New email must be different from your current email address');
      err.statusCode = 400;
      throw err;
    }

    const existingOwner = await prisma.user.findUnique({
      where: { email: newEmail },
      select: { id: true },
    });
    if (existingOwner) {
      const err = new Error('This email address is already registered to another account');
      err.statusCode = 409;
      throw err;
    }

    const otpResult = await requestEmailChangeOtp(userId, newEmail);
    return {
      newEmail,
      ...otpResult,
    };
  },

  async verifyEmailChange(userId, rawNewEmail, rawOtp) {
    const newEmail = validateEmailAddress(rawNewEmail);
    const otp = String(rawOtp || '').trim();
    if (!/^\d{6}$/.test(otp)) {
      const err = new Error('Verification code must be 6 digits');
      err.statusCode = 400;
      throw err;
    }

    await verifyEmailChangeOtp(userId, newEmail, otp);

    const updatedUser = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`smarttrip:user_email:${newEmail}`}, 0))`;

      const conflict = await tx.user.findUnique({
        where: { email: newEmail },
        select: { id: true },
      });
      if (conflict && conflict.id !== userId) {
        const err = new Error('This email address is already registered to another account');
        err.statusCode = 409;
        throw err;
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          email: newEmail,
          isEmailVerified: true,
        },
        select: USER_SAFE_SELECT,
      });

      await tx.otpChallenge.updateMany({
        where: {
          identifier: { startsWith: `email_change:${userId}:` },
          purpose: 'EMAIL_CHANGE',
          consumedAt: null,
        },
        data: { consumedAt: new Date() },
      });

      return updated;
    });

    try {
      await createNotification({
        userId,
        type: 'ACCOUNT_UPDATED',
        category: 'SECURITY',
        title: 'Email Address Updated',
        message: `Your SmartTrip account email was verified and updated to ${newEmail}.`,
        actionUrl: '/profile',
      });
    } catch {}

    return updatedUser;
  },

  async recordSearch(userId, searchType, params) {
    const query = JSON.stringify(params);
    const recent = await prisma.searchHistory.findFirst({
      where: { userId, searchType, query, createdAt: { gte: new Date(Date.now() - 30_000) } },
    });
    if (recent) return recent;
    return prisma.searchHistory.create({ data: { userId, searchType, query } });
  },

  async getSearchHistory(userId) {
    return prisma.searchHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  },
};

export { preferenceData };
