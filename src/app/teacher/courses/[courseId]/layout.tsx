'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';

export default function CourseHubLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const courseId = params.courseId as string;

  // Helper function to check which tab is currently active
  const isActive = (path: string) => {
    if (path === 'announcements' && pathname.endsWith(courseId)) return true;
    if (pathname.includes(path)) return true;
    return false;
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* 1. SHARED HEADER */}
      <div>
        <Link href={`/teacher/courses`} className="text-blue-600 hover:underline text-sm mb-2 block font-medium">
          &larr; Back to All Courses
        </Link>
        <h1 className="text-3xl font-bold text-gray-800">Course Management Hub</h1>
        <p className="text-gray-500 font-medium">Managing System ID: <span className="text-gray-800">{courseId}</span></p>
      </div>

      {/* 2. TAB NAVIGATION */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <Link 
            href={`/teacher/courses/${courseId}`}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-bold text-sm transition-colors
              ${isActive('announcements') 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            📢 Announcements
          </Link>
          
          <Link 
            href={`/teacher/courses/${courseId}/gradebook`}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-bold text-sm transition-colors
              ${isActive('gradebook') 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            📊 Granular Gradebook
          </Link>

          {/* You can add your Attendance tab here later! */}
          <Link 
            href={`/teacher/attendance?courseId=${courseId}`}
            className="whitespace-nowrap py-4 px-1 border-b-2 border-transparent font-bold text-sm text-gray-500 hover:text-gray-700 hover:border-gray-300 transition-colors"
          >
            📅 Attendance Tracker
          </Link>
        </nav>
      </div>

      {/* 3. DYNAMIC CONTENT (This is where the individual pages load) */}
      <div className="pt-4">
        {children}
      </div>
    </div>
  );
}