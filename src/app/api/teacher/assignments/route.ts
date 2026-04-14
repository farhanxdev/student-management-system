import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

// GET: Fetch all assignments for a specific course
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');

    if (!courseId) return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });

    const snapshot = await adminDb.collection('assignments')
      .where('courseId', '==', courseId)
      .orderBy('createdAt', 'asc')
      .get();

    const assignments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json(assignments, { status: 200 });
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json({ error: 'Failed to fetch assignments' }, { status: 500 });
  }
}

// POST: Create a new assignment
export async function POST(request: Request) {
  try {
    const { courseId, title, maxScore } = await request.json();

    if (!courseId || !title || !maxScore) {
      return NextResponse.json({ error: 'Course ID, Title, and Max Score are required' }, { status: 400 });
    }

    const newAssignmentRef = adminDb.collection('assignments').doc();
    await newAssignmentRef.set({
      courseId,
      title,
      maxScore: Number(maxScore),
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ 
      success: true, 
      assignment: { id: newAssignmentRef.id, courseId, title, maxScore: Number(maxScore) }
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating assignment:', error);
    return NextResponse.json({ error: error.message || 'Failed to create assignment' }, { status: 500 });
  }
}