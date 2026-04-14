import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function GET(request: Request) {
  try {
    // Extract the courseId from the URL query parameters
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');

    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    // Find all enrollments for this specific course
    const snapshot = await adminDb.collection('enrollments')
      .where('courseId', '==', courseId)
      .where('status', '==', 'enrolled')
      .get();

    const students = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return NextResponse.json(students, { status: 200 });
  } catch (error) {
    console.error('Error fetching roster:', error);
    return NextResponse.json({ error: 'Failed to fetch roster' }, { status: 500 });
  }
}