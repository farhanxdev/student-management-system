import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    // Await the cookies function (Next.js 15+ standard)
    const cookieStore = await cookies();
    
    // Delete the token
    cookieStore.delete('auth-token');
    
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to logout' }, { status: 500 });
  }
}