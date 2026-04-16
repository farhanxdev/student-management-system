import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin';

export async function GET() {
  try {
    // 1. Calculate Students per Faculty
    const usersSnap = await adminDb.collection('users').where('role', '==', 'student').get();
    const facultyCounts: Record<string, number> = {};
    
    usersSnap.forEach(doc => {
      const fac = doc.data().faculty || 'Unassigned';
      // Increment the count for this specific faculty
      facultyCounts[fac] = (facultyCounts[fac] || 0) + 1;
    });
    
    // Format the data perfectly for Recharts
    const facultyData = Object.keys(facultyCounts).map(name => ({ 
      name: name.replace('Faculty of ', ''), // Shorten names for the chart labels
      students: facultyCounts[name] 
    }));

    // 2. Calculate Revenue per Semester
    const paymentsSnap = await adminDb.collection('payments').where('status', '==', 'completed').get();
    const semesterRevenue: Record<string, number> = {};
    
    paymentsSnap.forEach(doc => {
      const sem = doc.data().semester || 'Unknown Term';
      semesterRevenue[sem] = (semesterRevenue[sem] || 0) + Number(doc.data().amount || 0);
    });

    const revenueData = Object.keys(semesterRevenue).map(name => ({ 
      name, 
      value: semesterRevenue[name] 
    }));

    return NextResponse.json({ facultyData, revenueData }, { status: 200 });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json({ error: 'Failed to generate analytics' }, { status: 500 });
  }
}