import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import {
  signAccessToken as jwtSignAccessToken,
  signRefreshToken as jwtSignRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  TokenPayload
} from './jwt';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAccessToken(user: { id: string; email: string; role: string; name: string }): string {
  return jwtSignAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
}

export function signRefreshToken(user: { id: string; email: string; role: string; name: string }): string {
  return jwtSignRefreshToken({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
}

/**
 * Retrieves the user from the incoming request.
 * Checks the Authorization header (access token) first, and falls back to the refresh token cookie.
 */
export async function getUserFromReq(req: NextRequest): Promise<TokenPayload | null> {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const accessToken = authHeader.substring(7);
    const decoded = verifyAccessToken(accessToken);
    if (decoded) {
      return decoded;
    }
  }

  // Fallback to refresh token cookie
  const refreshToken = req.cookies.get('refresh_token')?.value;
  if (refreshToken) {
    const decoded = verifyRefreshToken(refreshToken);
    if (decoded) {
      return decoded;
    }
  }

  return null;
}

/**
 * Server-side helper for Next.js App Router Server Components/Layouts.
 * Direct read of the HttpOnly refresh token cookie.
 */
export async function getServerUser(): Promise<TokenPayload | null> {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;
    if (!refreshToken) {
      return null;
    }
    return verifyRefreshToken(refreshToken);
  } catch (error) {
    return null;
  }
}
