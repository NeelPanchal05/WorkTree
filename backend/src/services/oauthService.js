import axios from 'axios';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const getGoogleClient = () => {
  if (!env.googleClientId || env.googleClientId === 'your_google_client_id') {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in backend/.env.'
    );
  }
  return new OAuth2Client(env.googleClientId);
};

const findOrCreateOAuthUser = async ({ provider, providerId, email, name, avatar }) => {
  const providerField = provider === 'google' ? 'googleId' : 'facebookId';
  const normalizedEmail = email.toLowerCase().trim();

  // 1. Check if user is already linked via provider ID
  let user = await User.findOne({ [providerField]: providerId });

  // 2. Otherwise check if an account already exists with this email and link it
  if (!user) {
    user = await User.findOne({ email: normalizedEmail });

    if (user) {
      if (!user.isActive) {
        throw new ApiError(
          HTTP_STATUS.FORBIDDEN,
          'Your account has been deactivated. Contact an administrator.'
        );
      }

      user[providerField] = providerId;
      if (!user.avatar && avatar) {
        user.avatar = avatar;
      }
      await user.save();
      return user;
    }
  }

  // 3. If existing linked user is found, verify active status
  if (user) {
    if (!user.isActive) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Your account has been deactivated. Contact an administrator.'
      );
    }
    return user;
  }

  // 4. Create a brand new user account (defaults to Member)
  user = await User.create({
    name: name?.trim() || normalizedEmail.split('@')[0],
    email: normalizedEmail,
    password: null,
    role: ROLES.MEMBER,
    authProvider: provider,
    [providerField]: providerId,
    avatar: avatar || '',
  });

  return user;
};

export const authenticateWithGoogle = async (idToken) => {
  const client = getGoogleClient();

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Invalid or expired Google authentication token.'
    );
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Google account did not provide required profile information.'
    );
  }

  if (!payload.email_verified) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Google email address is not verified.'
    );
  }

  return findOrCreateOAuthUser({
    provider: 'google',
    providerId: payload.sub,
    email: payload.email,
    name: payload.name,
    avatar: payload.picture,
  });
};

export const authenticateWithFacebook = async (accessToken) => {
  if (
    !env.facebookAppId ||
    !env.facebookAppSecret ||
    env.facebookAppId === 'your_facebook_app_id' ||
    env.facebookAppSecret === 'your_facebook_app_secret'
  ) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Facebook OAuth is not configured on the server. Set FACEBOOK_APP_ID and FACEBOOK_APP_SECRET in backend/.env.'
    );
  }

  // Step 1: Verify the token was issued for THIS Facebook App
  try {
    const appAccessToken = `${env.facebookAppId}|${env.facebookAppSecret}`;
    const debugRes = await axios.get('https://graph.facebook.com/debug_token', {
      params: {
        input_token: accessToken,
        access_token: appAccessToken,
      },
      timeout: 10000,
    });

    const tokenData = debugRes.data?.data;
    if (!tokenData?.is_valid || String(tokenData.app_id) !== String(env.facebookAppId)) {
      throw new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        'Invalid or expired Facebook access token.'
      );
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Failed to verify Facebook access token.'
    );
  }

  // Step 2: Fetch user profile from Facebook Graph API
  let profile;
  try {
    const profileRes = await axios.get('https://graph.facebook.com/me', {
      params: {
        fields: 'id,name,email,picture.type(large)',
        access_token: accessToken,
      },
      timeout: 10000,
    });
    profile = profileRes.data;
  } catch {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Could not retrieve profile details from Facebook.'
    );
  }

  if (!profile?.id) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Facebook profile data is incomplete.'
    );
  }

  if (!profile.email) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Facebook did not return an email address. Please grant email permission or sign in with email/password.'
    );
  }

  return findOrCreateOAuthUser({
    provider: 'facebook',
    providerId: profile.id,
    email: profile.email,
    name: profile.name,
    avatar: profile.picture?.data?.url || '',
  });
};