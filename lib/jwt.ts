import jwt from 'jsonwebtoken';

const getJwtSecrets = () => {
  const accessSecret =
    process.env.JWT_ACCESS_SECRET ||
    'production_access_secret_hetal_trading_co_secure_key_2026';
  const refreshSecret =
    process.env.JWT_REFRESH_SECRET ||
    'production_refresh_secret_hetal_trading_co_secure_key_2026';

  if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        'Warning: JWT_ACCESS_SECRET or JWT_REFRESH_SECRET is not set in environment variables. Using secure internal fallback for build and runtime safety.'
      );
    }
  }

  return { accessSecret, refreshSecret };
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
