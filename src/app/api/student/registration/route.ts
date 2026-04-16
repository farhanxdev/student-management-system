import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin'; // Adjust path if necessary
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';


export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    if (!secret) throw new Error('JWT_SECRET is missing');
    const decoded = jwt.verify(token, secret) as { uid: string };
    const studentId = decoded.uid;

    const studentDoc = await adminDb.collection('users').doc(studentId).get();
    const studentProfile = studentDoc.exists ? studentDoc.data() : {};

    // Fetch all available courses
    const coursesSnap = await adminDb.collection('courses').get();
    const courses = coursesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Fetch ALL enrollments for this student (past and present)
    const enrollmentsSnap = await adminDb.collection('enrollments')
      .where('studentId', '==', studentId)
      .get();
    
    // 1. Get currently enrolled IDs (to prevent double booking)
    const enrolledCourseIds = enrollmentsSnap.docs
      .filter(doc => doc.data().status === 'enrolled')
      .map(doc => doc.data().courseId);

    // 2. THE NEW PREREQUISITE LOGIC: Find courses they actually PASSED
    const passedCourseCodes: string[] = [];
    enrollmentsSnap.docs.forEach(doc => {
      const data = doc.data();
      // If they have a grade and it's NOT an F, they passed!
      if (data.grade && data.grade !== 'F' && data.grade !== '') {
        // Extract just the course code (e.g., extracting "CS-101" from "CS-101 - Intro to Tech")
        const code = data.courseName.split(' - ')[0].trim();
        passedCourseCodes.push(code);
      }
    });

    return NextResponse.json({ 
      courses, 
      enrolledCourseIds,
      passedCourseCodes, // Send the passed codes to the frontend!
      studentProfile: { program: studentProfile?.program || 'Undeclared' }
    }, { status: 200 });

  } catch (error) {
    console.error('Error fetching catalog:', error);
    return NextResponse.json({ error: 'Failed to load catalog' }, { status: 500 });
  }
}


// POST: Process a self-enrollment request
export async function POST(request: Request) {
  try {
    const { courseId, courseName, semester } = await request.json();

    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

 // Force TypeScript to treat this as a guaranteed string
    const secret = process.env.JWT_SECRET as string;
    
    // Keep your safety check for runtime!
    if (!secret) throw new Error('JWT_SECRET is missing');
    
    // Now TypeScript will stop complaining
    const decoded = jwt.verify(token, secret) as { uid: string, role: string };
    const studentId = decoded.uid;

    if (!courseId || !semester) {
      return NextResponse.json({ error: 'Course and Semester are required' }, { status: 400 });
    }

    // 1. Double-check if already enrolled (Security measure)
    const existingEnrollment = await adminDb.collection('enrollments')
      .where('studentId', '==', studentId)
      .where('courseId', '==', courseId)
      .where('semester', '==', semester)
      .get();

    if (!existingEnrollment.empty) {
      return NextResponse.json({ error: 'You are already enrolled in this course.' }, { status: 409 });
    }

    // 2. Fetch the student's name from the users collection for the enrollment record
    const userDoc = await adminDb.collection('users').doc(studentId).get();
    const studentName = userDoc.data()?.name || 'Unknown Student';

    // 3. Save the enrollment
    const enrollmentRef = adminDb.collection('enrollments').doc();
    await enrollmentRef.set({
      studentId,
      studentName,
      courseId,
      courseName,
      semester,
      grade: null,
      status: 'enrolled',
      enrolledAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, message: 'Successfully enrolled!' }, { status: 201 });
  } catch (error: any) {
    console.error('Error during self-enrollment:', error);
    return NextResponse.json({ error: error.message || 'Failed to enroll' }, { status: 500 });
  }
}