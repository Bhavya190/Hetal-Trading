import jwt from 'jsonwebtoken';

const getJwtSecrets = () => {
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;

  if (process.env.NODE_ENV === 'production') {
    if (!accessSecret || !refreshSecret) {
      throw new Error('FATAL SECURITY ERROR: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be configured in production!');
    }
    return { accessSecret, refreshSecret };
  }

  return {
    accessSecret: accessSecret || 'development_access_secret_patel_secure_key_123',
    refreshSecret: refreshSecret || 'development_refresh_secret_patel_secure_key_456',
  };
};

const { accessSecret: ACCESS_SECRET, refreshSecret: REFRESH_SECRET } = getJwtSecrets();

export interface TokenPayload {
  id: string;
  email: string;
  role: string;
  name: string;
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: '15m' });
}

export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, ACCESS_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, REFRESH_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}
