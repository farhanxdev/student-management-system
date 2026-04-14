import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin'; // Adjust if your path is different

// GET: Fetch all courses from Firestore
export async function GET() {
  try {
    // Note: We are now querying the 'courses' collection
    const snapshot = await adminDb.collection('courses').orderBy('createdAt', 'desc').get();
    const courses = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return NextResponse.json(courses, { status: 200 });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json({ error: 'Failed to fetch courses' }, { status: 500 });
  }
}

// POST: Create a new course in Firestore
export async function POST(request: Request) {
  try {
    const { courseCode, courseName, credits, professorId, professorName } = await request.json();

    if (!courseCode || !courseName) {
      return NextResponse.json({ error: 'Course Code and Course Name are required' }, { status: 400 });
    }

    const newCourseRef = adminDb.collection('courses').doc();
    
    await newCourseRef.set({
      courseCode,
      courseName,
      credits: Number(credits) || 3, // Default to 3 credits if left blank
      professorId: professorId || null,
      professorName: professorName || 'Unassigned',
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, message: 'Course created successfully' }, { status: 201 });

  } catch (error: any) {
    console.error('Error creating course:', error);
    return NextResponse.json({ error: error.message || 'Failed to create course' }, { status: 500 });
  }
}