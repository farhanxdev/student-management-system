import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function POST(request: Request) {
  try {
    const { courseId, gradesData } = await request.json();

    if (!courseId || !gradesData || !Array.isArray(gradesData)) {
      return NextResponse.json({ error: 'Invalid grading data' }, { status: 400 });
    }

    // Initialize a Firebase Batch Write for atomic updates
    const batch = adminDb.batch();
    let updatedCount = 0;

    for (const record of gradesData) {
      // We need the specific document ID of the enrollment to update it
      if (record.enrollmentId && record.grade) {
        const enrollmentRef = adminDb.collection('enrollments').doc(record.enrollmentId);
        
        batch.update(enrollmentRef, {
          grade: record.grade,
          gradedAt: new Date().toISOString(),
        });
        updatedCount++;
      }
    }

    if (updatedCount === 0) {
      return NextResponse.json({ error: 'No valid grades provided to update.' }, { status: 400 });
    }

    // Execute the batch update
    await batch.commit();

    return NextResponse.json({ 
      success: true, 
      message: `Successfully published grades for ${updatedCount} student(s)!` 
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error saving grades:', error);
    return NextResponse.json({ error: error.message || 'Failed to save grades' }, { status: 500 });
  }
}