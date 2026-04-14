import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function POST(request: Request) {
  try {
    // We now expect an array of 'courses' instead of a single courseId
    const { studentId, studentName, courses, semester } = await request.json();

    if (!studentId || !courses || courses.length === 0 || !semester) {
      return NextResponse.json({ error: 'Student, Semester, and at least one Course are required' }, { status: 400 });
    }

    // Initialize a Firebase Batch Write
    const batch = adminDb.batch();
    const enrolledAt = new Date().toISOString();
    let addedCount = 0;

    // Loop through every selected course
    for (const course of courses) {
      // 1. Check if they are already enrolled in THIS specific course
      const existingEnrollment = await adminDb.collection('enrollments')
        .where('studentId', '==', studentId)
        .where('courseId', '==', course.courseId)
        .where('semester', '==', semester)
        .get();

      // 2. If they aren't enrolled, add it to our batch job
      if (existingEnrollment.empty) {
        const enrollmentRef = adminDb.collection('enrollments').doc();
        batch.set(enrollmentRef, {
          studentId,
          studentName,
          courseId: course.courseId,
          courseName: course.courseName,
          semester,
          grade: null,
          status: 'enrolled',
          enrolledAt,
        });
        addedCount++;
      }
    }

    if (addedCount === 0) {
      return NextResponse.json({ error: 'Student is already enrolled in all selected courses.' }, { status: 409 });
    }

    // 3. Execute the batch write to save all enrollments instantly
    await batch.commit();

    return NextResponse.json({ 
      success: true, 
      message: `Successfully enrolled in ${addedCount} course(s)!` 
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error enrolling student:', error);
    return NextResponse.json({ error: error.message || 'Failed to enroll student' }, { status: 500 });
  }
}