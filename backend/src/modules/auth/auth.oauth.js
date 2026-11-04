import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env.js';

let client = null;

function getClient() {
  if (!env.GOOGLE_CLIENT_ID) {
    return null;
  }
  if (!client) {
    client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  }
  return client;
}

/**
 * Validates a Google ID token server-side with strict audience, issuer, expiry, and email verification checks.
 * @param {string} idToken
 * @returns {Promise<Object>} Verified payload { email, name, sub, picture, email_verified }
 */
export const verifyGoogleToken = async (idToken) => {
  const oAuthClient = getClient();
  if (!oAuthClient) {
    const error = new Error('Google OAuth is not configured on this server');
    error.statusCode = 501;
    throw error;
  }

  try {
    const ticket = await oAuthClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      throw new Error('Empty token payload');
    }

    // Verify issuer
    const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
    if (!validIssuers.includes(payload.iss)) {
      throw new Error('Invalid token issuer');
    }

    // Verify token expiration
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      throw new Error('Google token has expired');
    }

    // Verify email verification status
    if (!payload.email_verified) {
      const error = new Error('Google account email is not verified');
      error.statusCode = 403;
      throw error;
    }

    return payload;
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    const tokenError = new Error('Invalid Google ID token');
    tokenError.statusCode = 401;
    throw tokenError;
  }
};
