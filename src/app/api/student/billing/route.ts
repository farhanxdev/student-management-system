import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin'; // Adjust path if necessary
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const COST_PER_CREDIT = 300; // University rate: $300 per credit hour
// With this dynamic fetch:
const settingsDoc = await adminDb.collection('settings').doc('academic').get();
const CURRENT_SEMESTER = settingsDoc.data()?.currentSemester || 'Fall 2026';

// GET: Calculate the student's current tuition invoice
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { uid: string };
    const studentId = decoded.uid;

    // 1. Fetch active enrollments for the current semester
    const enrollmentsSnap = await adminDb.collection('enrollments')
      .where('studentId', '==', studentId)
      .where('semester', '==', CURRENT_SEMESTER)
      .where('status', '==', 'enrolled')
      .get();

    if (enrollmentsSnap.empty) {
      return NextResponse.json({ totalCredits: 0, totalTuition: 0, totalPaid: 0, balance: 0, costPerCredit: COST_PER_CREDIT }, { status: 200 });
    }

    // 2. Fetch course details to get the exact Credits for each class
    const courseIds = enrollmentsSnap.docs.map(doc => doc.data().courseId);
    const coursePromises = courseIds.map(id => adminDb.collection('courses').doc(id).get());
    const courseDocs = await Promise.all(coursePromises);
    
    let totalCredits = 0;
    courseDocs.forEach(doc => {
      if (doc.exists) {
        // Default to 3 credits if the Admin forgot to set it during course creation
        totalCredits += Number(doc.data()?.credits || 3); 
      }
    });

    const totalTuition = totalCredits * COST_PER_CREDIT;

    // 3. Fetch all payments the student has made for this semester
    const paymentsSnap = await adminDb.collection('payments')
      .where('studentId', '==', studentId)
      .where('semester', '==', CURRENT_SEMESTER)
      .get();

    let totalPaid = 0;
    paymentsSnap.forEach(doc => {
      totalPaid += Number(doc.data().amount);
    });

    // 4. Calculate Final Balance
    const balance = totalTuition - totalPaid;

    return NextResponse.json({
      totalCredits,
      totalTuition,
      totalPaid,
      balance,
      costPerCredit: COST_PER_CREDIT
    }, { status: 200 });

  } catch (error) {
    console.error('Error fetching billing data:', error);
    return NextResponse.json({ error: 'Failed to load billing data' }, { status: 500 });
  }
}

// POST: Process a new payment transaction
export async function POST(request: Request) {
  try {
    const { amount } = await request.json();

    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { uid: string };
    const studentId = decoded.uid;

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Invalid payment amount' }, { status: 400 });
    }

    // Save the transaction receipt to the database
    await adminDb.collection('payments').add({
      studentId,
      semester: CURRENT_SEMESTER,
      amount: Number(amount),
      status: 'completed',
      timestamp: new Date().toISOString(),
      transactionId: `TXN-${Math.floor(Math.random() * 100000000)}` // Generate a fake bank receipt ID
    });

    return NextResponse.json({ success: true, message: 'Payment processed successfully!' }, { status: 201 });
  } catch (error: any) {
    console.error('Error processing payment:', error);
    return NextResponse.json({ error: 'Failed to process payment' }, { status: 500 });
  }
}