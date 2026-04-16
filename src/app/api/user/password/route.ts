import { NextResponse } from 'next/server';
import { adminAuth } from '@/src/lib/firebaseAdmin';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function POST(request: Request) {
  try {
    const { newPassword } = await request.json();

    // 1. Basic Security Validation
    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long.' }, { status: 400 });
    }

    // 2. Authenticate the User securely
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { uid: string };
    const userId = decoded.uid;

    // 3. Update the password in Firebase Authentication
    await adminAuth.updateUser(userId, {
      password: newPassword,
    });

    return NextResponse.json({ success: true, message: 'Password updated successfully!' }, { status: 200 });

  } catch (error: any) {
    console.error('Password update error:', error);
    return NextResponse.json({ error: 'Failed to update password. Please try again.' }, { status: 500 });
  }
}