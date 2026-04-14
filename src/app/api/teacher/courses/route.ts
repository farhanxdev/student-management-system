import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function GET() {
  try {
    // 1. Get the secure HTTP-only cookie
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Decode the JWT to get the professor's UID
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is missing');
    
    const decoded = jwt.verify(token, secret) as { uid: string, role: string };

    // 3. Query Firestore for courses specifically assigned to this professor's ID
    const snapshot = await adminDb.collection('courses')
      .where('professorId', '==', decoded.uid)
      .get();

    const courses = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return NextResponse.json(courses, { status: 200 });

  } catch (error) {
    console.error('Error fetching professor courses:', error);
    return NextResponse.json({ error: 'Failed to fetch courses' }, { status: 500 });
  }
}