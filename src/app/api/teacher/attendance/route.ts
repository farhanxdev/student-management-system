import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function POST(request: Request) {
  try {
    const { courseId, date, records } = await request.json();

    if (!courseId || !date || !records) {
      return NextResponse.json({ error: 'Missing required attendance data' }, { status: 400 });
    }

    // Create a unique ID based on the course and date (e.g., "course123_2026-04-14")
    const attendanceDocId = `${courseId}_${date}`;
    
    // Save the attendance record to a new 'attendance' collection
    await adminDb.collection('attendance').doc(attendanceDocId).set({
      courseId,
      date,
      records, // This is an array of { studentId, studentName, status }
      recordedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, message: 'Attendance saved successfully!' }, { status: 201 });
  } catch (error: any) {
    console.error('Error saving attendance:', error);
    return NextResponse.json({ error: error.message || 'Failed to save attendance' }, { status: 500 });
  }
}