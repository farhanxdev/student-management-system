import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function GET() {
  try {
    const snapshot = await adminDb.collection('courses').get();
    const courses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json(courses, { status: 200 });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json({ error: 'Failed to fetch courses' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // Add 'prerequisites' to the destructured payload
    const { courseCode, courseName, credits, professorId, professorName, faculty, program, prerequisites } = await request.json();

    if (!courseCode || !courseName || !professorId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Convert comma-separated string "CS-101, MATH-201" into a clean array ["CS-101", "MATH-201"]
    const prereqArray = prerequisites 
      ? prerequisites.split(',').map((p: string) => p.trim().toUpperCase()).filter((p: string) => p !== '') 
      : [];

    const newCourseRef = adminDb.collection('courses').doc();
    await newCourseRef.set({
      courseCode: courseCode.toUpperCase(),
      courseName,
      credits: Number(credits) || 3,
      professorId,
      professorName,
      faculty: faculty || 'General',
      program: program || 'General Elective',
      prerequisites: prereqArray, // Save the array to the database!
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, message: 'Course created successfully' }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating course:', error);
    return NextResponse.json({ error: error.message || 'Failed to create course' }, { status: 500 });
  }
}