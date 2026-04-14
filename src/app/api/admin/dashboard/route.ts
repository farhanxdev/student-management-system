import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function GET() {
  try {
    // Fetch all necessary collections in parallel for maximum speed
    const [usersSnap, coursesSnap, enrollmentsSnap] = await Promise.all([
      adminDb.collection('users').get(),
      adminDb.collection('courses').get(),
      adminDb.collection('enrollments').get()
    ]);

    let studentCount = 0;
    let professorCount = 0;

    // Categorize users by their roles
    usersSnap.forEach(doc => {
      const role = doc.data().role;
      if (role === 'student') studentCount++;
      if (role === 'teacher' || role === 'professor') professorCount++; // Accounting for both terms
    });

    // Return the aggregated statistics
    return NextResponse.json({
      totalStudents: studentCount,
      totalProfessors: professorCount,
      totalCourses: coursesSnap.size,
      totalEnrollments: enrollmentsSnap.size
    }, { status: 200 });

  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json({ error: 'Failed to load statistics' }, { status: 500 });
  }
}