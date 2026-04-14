import { NextResponse } from 'next/server';
import { adminDb } from '@/src/lib/firebaseAdmin'; // Adjust path if needed

// GET: Fetch the current active semester
export async function GET() {
  try {
    const settingsDoc = await adminDb.collection('settings').doc('academic').get();
    
    if (!settingsDoc.exists) {
      // If it doesn't exist yet, default to our current hardcoded value
      return NextResponse.json({ currentSemester: 'Fall 2026' }, { status: 200 });
    }

    return NextResponse.json(settingsDoc.data(), { status: 200 });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 });
  }
}

// POST: Execute the Semester Rollover
export async function POST(request: Request) {
  try {
    const { newSemester } = await request.json();

    if (!newSemester || newSemester.trim() === '') {
      return NextResponse.json({ error: 'A valid semester name is required.' }, { status: 400 });
    }

    // Update the global academic settings document
    await adminDb.collection('settings').doc('academic').set({
      currentSemester: newSemester,
      lastRolloverAt: new Date().toISOString()
    }, { merge: true });

    return NextResponse.json({ 
      success: true, 
      message: `System successfully rolled over to ${newSemester}!` 
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error executing rollover:', error);
    return NextResponse.json({ error: 'Failed to execute rollover' }, { status: 500 });
  }
}