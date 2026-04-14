'use client';

import { useState, useEffect } from 'react';

interface Course {
  id: string;
  courseCode: string;
  courseName: string;
  credits: number;
  professorName: string;
  meetingDays: string;
  meetingTime: string;
  location: string; 
}

export default function CourseRegistrationPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [message, setMessage] = useState({ text: '', type: '' });

  const currentSemester = "Fall 2026"; // In a real app, this might come from a global settings database

  const fetchCatalog = async () => {
    try {
      const res = await fetch('/api/student/registration');
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses);
        setEnrolledIds(data.enrolledCourseIds);
      }
    } catch (error) {
      console.error('Failed to fetch catalog:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const handleEnroll = async (course: Course) => {
    setProcessingId(course.id);
    setMessage({ text: '', type: '' });

    try {
      const res = await fetch('/api/student/registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: course.id,
          courseName: `${course.courseCode} - ${course.courseName}`,
          semester: currentSemester
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: `Successfully enrolled in ${course.courseCode}!`, type: 'success' });
        // Refresh the catalog so the button turns to "Enrolled"
        fetchCatalog();
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Course Registration</h1>
        <p className="text-gray-600">Browse the university catalog and register for your {currentSemester} classes.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg mb-6 font-medium text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-800 border border-green-200'}`}>
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center">
          <p className="text-gray-500 animate-pulse font-medium">Loading course catalog...</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="py-12 text-center bg-white rounded-lg border border-gray-200 shadow-sm">
          <p className="text-gray-600 font-medium">No courses are currently available for registration.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map(course => {
            const isEnrolled = enrolledIds.includes(course.id);
            const isProcessing = processingId === course.id;

            return (
              <div key={course.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-bold text-emerald-900">{course.courseCode}</h3>
                    <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-1 rounded">
                      {course.credits || 3} Credits
                    </span>
                  </div>
                  <p className="font-medium text-gray-800 mb-4">{course.courseName}</p>
                  
                  <div className="space-y-2 text-sm text-gray-600 mb-6">
                    <p className="flex items-center"><span className="w-5">👨‍🏫</span> {course.professorName || 'TBA'}</p>
                    <p className="flex items-center"><span className="w-5">📅</span> {course.meetingDays || 'TBA'} • {course.meetingTime || 'TBA'}</p>
                    <p className="flex items-center"><span className="w-5">📍</span> {course.location || 'TBA'}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleEnroll(course)}
                  disabled={isEnrolled || isProcessing}
                  className={`w-full py-2.5 rounded font-bold transition shadow-sm
                    ${isEnrolled 
                      ? 'bg-gray-100 text-gray-500 cursor-not-allowed border border-gray-200' 
                      : isProcessing 
                        ? 'bg-emerald-400 text-white cursor-wait'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                >
                  {isEnrolled ? '✓ Enrolled' : isProcessing ? 'Processing...' : 'Enroll Now'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}