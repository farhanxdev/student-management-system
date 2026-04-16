import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/src/lib/firebaseAdmin';

// GET: Fetch all users from Firestore
export async function GET() {
  try {
    const snapshot = await adminDb.collection('users').get();
    const users = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return NextResponse.json(users, { status: 200 });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

// POST: Create a new user in Firebase Auth and save their role in Firestore
export async function POST(request: Request) {
  try {
    const { name, email, password, role, faculty, program } = await request.json();

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Create the user securely in Firebase Authentication
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: name,
    });

    // 2. Prepare the data payload for Firestore
    const userData: any = {
      email: userRecord.email,
      name: userRecord.displayName,
      role: role,
      createdAt: new Date().toISOString(),
    };

    // 3. ONLY add Faculty and Program if the user is a student
    if (role === 'student') {
      userData.faculty = faculty || 'Unassigned';
      userData.program = program || 'Undeclared';
    }

    // 4. Save their details in the Firestore 'users' collection
    await adminDb.collection('users').doc(userRecord.uid).set(userData);

    return NextResponse.json({ success: true, message: 'User created successfully' }, { status: 201 });

  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: error.message || 'Failed to create user' }, { status: 500 });
  }
}