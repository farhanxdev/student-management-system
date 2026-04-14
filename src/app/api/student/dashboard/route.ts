import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin'; // Using your specific import path
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function GET() {
  try {
    // 1. Authenticate the student via secure cookie
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is missing');
    
    const decoded = jwt.verify(token, secret) as { uid: string, role: string };
    const studentId = decoded.uid;

    // 2. Fetch the student's enrollments
    const enrollmentsSnap = await adminDb.collection('enrollments')
      .where('studentId', '==', studentId)
      .where('status', '==', 'enrolled')
      .get();

    if (enrollmentsSnap.empty) {
      return NextResponse.json({ courses: [] }, { status: 200 });
    }

    // 3. Fetch the actual course details to get the schedule (Times, Days, Locations)
    const courseIds = enrollmentsSnap.docs.map(doc => doc.data().courseId);
    
    // Fetch all corresponding courses in parallel
    const coursePromises = courseIds.map(id => adminDb.collection('courses').doc(id).get());
    const courseDocs = await Promise.all(coursePromises);
    
    // Create a map of live course details for quick lookup
    const courseDetailsMap: Record<string, any> = {};
    courseDocs.forEach(doc => {
      if (doc.exists) courseDetailsMap[doc.id] = doc.data();
    });

    // 4. Merge everything together: Enrollments + Grades + Schedule Data
    const courses = enrollmentsSnap.docs.map(doc => {
      const data = doc.data();
      const liveCourseData = courseDetailsMap[data.courseId] || {}; 
      
      return {
        id: doc.id,
        courseId: data.courseId as string,
        courseName: data.courseName as string,
        semester: data.semester as string,
        grade: (data.grade as string) || null, // Extracting the grade
        meetingDays: liveCourseData.meetingDays || 'TBA', // Extracting schedule
        meetingTime: liveCourseData.meetingTime || 'TBA', 
        location: liveCourseData.location || 'TBA', 
        attendance: { present: 0, absent: 0, late: 0 } // Initializing attendance tracker
      };
    });

    // 5. Fetch attendance records for these specific courses
    // Firestore 'in' queries are limited to 10 items, perfect for a semester load
    const attendanceSnap = await adminDb.collection('attendance')
      .where('courseId', 'in', courseIds)
      .get();

    // 6. Calculate attendance stats for this specific student
    attendanceSnap.forEach(doc => {
      const data = doc.data();
      // Find the specific student's record in the daily attendance array
      const studentRecord = data.records?.find((r: any) => r.studentId === studentId);
      
      if (studentRecord) {
        // Find the matching course in our array and increment the correct stat
        const courseIndex = courses.findIndex(c => c.courseId === data.courseId);
        if (courseIndex !== -1) {
          const status = studentRecord.status.toLowerCase();
          if (status === 'present') courses[courseIndex].attendance.present++;
          if (status === 'absent') courses[courseIndex].attendance.absent++;
          if (status === 'late') courses[courseIndex].attendance.late++;
        }
      }
    });

    // 7. Return the massive, unified dataset to the frontend
    return NextResponse.json({ courses }, { status: 200 });

  } catch (error) {
    console.error('Error fetching student dashboard:', error);
    return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 });
  }
}