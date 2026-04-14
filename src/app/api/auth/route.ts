import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/src/lib/firebaseAdmin'; // Adjust path if your lib is elsewhere
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { firebaseToken } = await request.json();

    // 1. Verify the Firebase token to ensure the login is legitimate
    const decodedToken = await adminAuth.verifyIdToken(firebaseToken);
    const uid = decodedToken.uid;

    // 2. Fetch the user's role from your Firestore database
    // (Assuming you have a 'users' collection where documents are named by UID)
    const userDoc = await adminDb.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User data not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const userRole = userData?.role || 'student'; // Default to student if no role is found

    // 3. Create your custom JWT
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) throw new Error('JWT_SECRET is missing');

    const customJwt = jwt.sign(
      { uid: uid, role: userRole }, 
      jwtSecret, 
      { expiresIn: '1d' } // Token expires in 1 day
    );

  // 1. Await the cookies function first
const cookieStore = await cookies();

// 2. Then set your token
cookieStore.set('auth-token', customJwt, {
  httpOnly: true, // Prevents JavaScript from reading the cookie (XSS protection)
  secure: process.env.NODE_ENV === 'production', // Only sent over HTTPS in production
  sameSite: 'lax',
  maxAge: 60 * 60 * 24, // 1 day in seconds
  path: '/',
});

    return NextResponse.json({ success: true, role: userRole }, { status: 200 });

  } catch (error) {
    console.error('Auth Error:', error);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}