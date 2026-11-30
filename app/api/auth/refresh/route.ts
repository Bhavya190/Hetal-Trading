import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRefreshToken } from '@/lib/jwt';
import { signAccessToken, signRefreshToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json(
        { authenticated: false, error: 'Refresh token missing' },
        { status: 200 }
      );
    }

    // Verify token
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return NextResponse.json(
        { authenticated: false, error: 'Invalid refresh token' },
        { status: 200 }
      );
    }

    // Check user in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
    });

    if (!user) {
      return NextResponse.json(
        { authenticated: false, error: 'User not found' },
        { status: 200 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { authenticated: false, error: 'User is inactive' },
        { status: 200 }
      );
    }

    // Rotate tokens (generate new access and refresh token)
    const userPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    const newAccessToken = signAccessToken(userPayload);
    const newRefreshToken = signRefreshToken(userPayload);

    // Prepare response
    const response = NextResponse.json({
      authenticated: true,
      accessToken: newAccessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      },
    });

    // Rotate refresh token cookie
    response.cookies.set('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Refresh token error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred during token refresh' },
      { status: 500 }
    );
  }
}
