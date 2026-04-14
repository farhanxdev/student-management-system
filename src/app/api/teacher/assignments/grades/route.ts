import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function POST(request: Request) {
  try {
    const { assignmentId, gradesData } = await request.json();

    if (!assignmentId || !gradesData || !Array.isArray(gradesData)) {
      return NextResponse.json({ error: 'Invalid grading payload' }, { status: 400 });
    }

    const batch = adminDb.batch();
    let updatedCount = 0;

    // gradesData looks like: [{ enrollmentId: "123", score: 85 }, ...]
    for (const record of gradesData) {
      if (record.enrollmentId && record.score !== undefined) {
        const enrollmentRef = adminDb.collection('enrollments').doc(record.enrollmentId);
        
        // We use dot notation to update a specific key inside the assignmentScores map
        // This ensures we don't overwrite other assignment grades!
        batch.update(enrollmentRef, {
          [`assignmentScores.${assignmentId}`]: Number(record.score)
        });
        updatedCount++;
      }
    }

    if (updatedCount === 0) return NextResponse.json({ error: 'No grades to update.' }, { status: 400 });

    await batch.commit();

    return NextResponse.json({ success: true, message: `Saved ${updatedCount} grades successfully!` }, { status: 200 });
  } catch (error: any) {
    console.error('Error saving assignment grades:', error);
    return NextResponse.json({ error: error.message || 'Failed to save grades' }, { status: 500 });
  }
}