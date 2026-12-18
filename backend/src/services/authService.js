const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sequelize, User, RefreshToken } = require('../models');
const config = require('../config/env');
const {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} = require('../utils/errors');

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      type: 'access',
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      type: 'refresh',
      jti: crypto.randomUUID(),
    },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    is_active: user.is_active,
    created_at: user.created_at,
  };
}

async function issueTokenPair(user, transaction = null) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const decodedRefresh = jwt.decode(refreshToken);
  const expiresAt = new Date(decodedRefresh.exp * 1000);

  await RefreshToken.create(
    {
      user_id: user.id,
      token_hash: hashToken(refreshToken),
      expires_at: expiresAt,
    },
    transaction ? { transaction } : undefined
  );

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: config.jwt.expiresIn,
    token: accessToken,
  };
}

async function register({ name, email, password, phone }) {
  const existing = await User.findOne({ where: { email: email.toLowerCase() } });
  if (existing) {
    throw new ConflictError('Email is already registered', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password_hash: passwordHash,
    phone: phone || null,
    role: 'customer',
    is_active: true,
  });

  const tokens = await issueTokenPair(user);
  return { user: sanitizeUser(user), ...tokens };
}

async function login({ email, password }) {
  const user = await User.findOne({ where: { email: email.toLowerCase() } });
  if (!user || !user.is_active) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.is_active) {
    throw new BadRequestError('Account is inactive');
  }

  const tokens = await issueTokenPair(user);
  return { user: sanitizeUser(user), ...tokens };
}

/**
 * Rotates refresh token:
 * - Verifies JWT signature & DB record
 * - If a revoked token is reused, revokes all tokens for the user (theft protection)
 * - Revokes old token and issues a new access + refresh token pair
 */
async function refreshSession(rawRefreshToken) {
  let decoded;
  try {
    decoded = jwt.verify(rawRefreshToken, config.jwt.refreshSecret);
  } catch (err) {
    throw new UnauthorizedError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  if (decoded.type !== 'refresh') {
    throw new UnauthorizedError('Invalid token type', 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(rawRefreshToken);

  return sequelize.transaction(async (t) => {
    const storedToken = await RefreshToken.findOne({
      where: { token_hash: tokenHash },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!storedToken) {
      throw new UnauthorizedError('Refresh token not recognized', 'INVALID_REFRESH_TOKEN');
    }

    if (storedToken.revoked_at) {
      // Reuse detected: revoke all active refresh tokens for this user
      await RefreshToken.update(
        { revoked_at: new Date() },
        { where: { user_id: storedToken.user_id, revoked_at: null }, transaction: t }
      );
      throw new UnauthorizedError(
        'Refresh token has been revoked (reuse detected)',
        'REFRESH_TOKEN_REVOKED'
      );
    }

    if (new Date(storedToken.expires_at) <= new Date()) {
      throw new UnauthorizedError('Refresh token has expired', 'REFRESH_TOKEN_EXPIRED');
    }

    const user = await User.findByPk(storedToken.user_id, { transaction: t });
    if (!user || !user.is_active) {
      throw new UnauthorizedError('User account is inactive or missing');
    }

    const newTokens = await issueTokenPair(user, t);
    storedToken.revoked_at = new Date();
    storedToken.replaced_by_hash = hashToken(newTokens.refresh_token);
    await storedToken.save({ transaction: t });

    return {
      user: sanitizeUser(user),
      ...newTokens,
    };
  });
}

async function logout(rawRefreshToken) {
  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await RefreshToken.findOne({ where: { token_hash: tokenHash } });
  if (storedToken && !storedToken.revoked_at) {
    storedToken.revoked_at = new Date();
    await storedToken.save();
  }
  return { logged_out: true };
}

async function getProfile(userId) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return sanitizeUser(user);
}

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  getProfile,
  sanitizeUser,
};
