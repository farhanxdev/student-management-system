import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function POST(request: Request) {
  try {
    const { courseId, meetingDays, meetingTime, location } = await request.json();

    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    // Update the specific course document with the new schedule details
    await adminDb.collection('courses').doc(courseId).update({
      meetingDays: meetingDays || 'TBA',
      meetingTime: meetingTime || 'TBA',
      location: location || 'TBA',
      scheduleUpdatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, message: 'Schedule updated successfully!' }, { status: 200 });

  } catch (error: any) {
    console.error('Error updating schedule:', error);
    return NextResponse.json({ error: error.message || 'Failed to update schedule' }, { status: 500 });
  }
}