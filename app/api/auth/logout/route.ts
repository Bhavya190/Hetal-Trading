import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromReq(req);
    
    if (user) {
      // Log logout event
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGOUT_SUCCESS',
          meta: { email: user.email },
        },
      });
    }

    const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
    
    // Clear cookie by setting maxAge to 0
    response.cookies.set('refresh_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // Delete cookie
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ error: 'Failed to logout' }, { status: 500 });
  }
}
