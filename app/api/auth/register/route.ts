import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(_req: NextRequest) {
  return NextResponse.json(
    {
      error:
        'Public registration is disabled. Only an administrator can create Admin or Accountant accounts.',
    },
    { status: 403 }
  );
}
