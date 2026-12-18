import { NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'Missing Authorization Bearer token.' },
      { status: 401 }
    );
  }

  const idToken = authHeader.slice(7).trim();
  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    return NextResponse.json({
      verified: true,
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified: decoded.email_verified ?? false,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid or expired identity token.' },
      { status: 401 }
    );
  }
}
