import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Define which paths require which roles
  const isAdminPath = path.startsWith('/admin');
  const isTeacherPath = path.startsWith('/teacher');
  const isStudentPath = path.startsWith('/student');

  // If the path doesn't require protection, let it pass
  if (!isAdminPath && !isTeacherPath && !isStudentPath) {
    return NextResponse.next();
  }

  // Get the token from the cookies
  const token = request.cookies.get('auth-token')?.value;

  // If there's no token, redirect to login
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    // Verify the JWT using 'jose'
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    const userRole = payload.role as string;

    // Route Protection Logic
    if (isAdminPath && userRole !== 'admin') {
      return NextResponse.redirect(new URL('/student/dashboard', request.url)); // Or an unauthorized page
    }
    if (isTeacherPath && userRole !== 'teacher' && userRole !== 'admin') {
      return NextResponse.redirect(new URL('/student/dashboard', request.url));
    }
    if (isStudentPath && userRole !== 'student' && userRole !== 'admin' && userRole !== 'teacher') {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // If they pass the checks, let them proceed to the page!
    return NextResponse.next();

  } catch (error) {
    // If the token is invalid or expired, clear it and redirect to login
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('auth-token');
    return response;
  }
}

// Optimize middleware to only run on specific routes
export const config = {
  matcher: ['/admin/:path*', '/teacher/:path*', '/student/:path*'],
};