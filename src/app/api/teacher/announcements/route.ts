import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

// POST: Create a new announcement
export async function POST(request: Request) {
  try {
    const { courseId, courseName, title, message } = await request.json();

    if (!courseId || !title || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Authenticate Teacher
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { uid: string };
    const teacherId = decoded.uid;

    // Fetch Teacher's Name
    const teacherDoc = await adminDb.collection('users').doc(teacherId).get();
    const professorName = teacherDoc.exists ? teacherDoc.data()?.name : 'Professor';

    // Save Announcement to Firestore
    const newAnnouncement = {
      courseId,
      courseName,
      professorId: teacherId,
      professorName,
      title,
      message,
      datePosted: new Date().toISOString(),
    };

    const docRef = await adminDb.collection('announcements').add(newAnnouncement);

    return NextResponse.json({ success: true, id: docRef.id, ...newAnnouncement }, { status: 201 });
  } catch (error: any) {
    console.error('Error posting announcement:', error);
    return NextResponse.json({ error: 'Failed to post announcement' }, { status: 500 });
  }
}

// GET: Fetch announcements for a specific course
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');

    if (!courseId) return NextResponse.json({ error: 'Course ID required' }, { status: 400 });

    const snapshot = await adminDb.collection('announcements')
      .where('courseId', '==', courseId)
      .get();

    // Sort by newest first in JavaScript to avoid needing a complex Firebase composite index
    const announcements = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => new Date(b.datePosted).getTime() - new Date(a.datePosted).getTime());

    return NextResponse.json(announcements, { status: 200 });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    return NextResponse.json({ error: 'Failed to fetch announcements' }, { status: 500 });
  }
}