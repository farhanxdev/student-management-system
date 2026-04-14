'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

export default function AttendancePage() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get('courseId') || '';

  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState(initialCourseId);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]); // Today's date
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  // 1. Fetch the Professor's Courses
  useEffect(() => {
    const fetchCourses = async () => {
      const res = await fetch('/api/teacher/courses');
      if (res.ok) setCourses(await res.json());
    };
    fetchCourses();
  }, []);

  // 2. Fetch the roster whenever a course is selected
  useEffect(() => {
    if (!selectedCourse) return;
    const fetchRoster = async () => {
      setLoading(true);
      const res = await fetch(`/api/teacher/enrollments?courseId=${selectedCourse}`);
      if (res.ok) {
        const roster = await res.json();
        setStudents(roster);
        
        // Auto-fill everyone as 'Present' by default to save the professor time!
        const defaultAttendance: Record<string, string> = {};
        roster.forEach((s: any) => defaultAttendance[s.studentId] = 'Present');
        setAttendance(defaultAttendance);
      }
      setLoading(false);
    };
    fetchRoster();
  }, [selectedCourse]);

  // Handle Radio Button Changes
  const handleStatusChange = (studentId: string, status: string) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  // Submit Attendance to Database
  const submitAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Saving attendance...', type: 'info' });

    // Format the data for our API
    const records = students.map(student => ({
      studentId: student.studentId,
      studentName: student.studentName,
      status: attendance[student.studentId]
    }));

    try {
      const res = await fetch('/api/teacher/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: selectedCourse, date, records }),
      });

      if (res.ok) {
        setMessage({ text: 'Attendance recorded successfully!', type: 'success' });
      } else {
        throw new Error('Failed to save attendance');
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Attendance Tracker</h1>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Course</label>
            <select 
              value={selectedCourse} 
              onChange={(e) => setSelectedCourse(e.target.value)} 
              className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">-- Choose a Course --</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>{course.courseCode} - {course.courseName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)} 
              className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {selectedCourse && (
        <form onSubmit={submitAttendance} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Class Roster</h2>
          
          {message.text && (
            <div className={`p-3 rounded mb-4 text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
              {message.text}
            </div>
          )}

          {loading ? (
            <p className="text-gray-500">Loading students...</p>
          ) : students.length === 0 ? (
            <p className="text-gray-500">No students enrolled in this course.</p>
          ) : (
            <>
              <div className="space-y-4 mb-6 max-h-96 overflow-y-auto pr-2">
                {students.map(student => (
                  <div key={student.studentId} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50 border border-gray-100 rounded">
                    <span className="font-bold text-gray-800 mb-3 sm:mb-0">{student.studentName}</span>
                    
                    <div className="flex space-x-4">
                      <label className="flex items-center cursor-pointer">
                        <input type="radio" name={`status-${student.studentId}`} checked={attendance[student.studentId] === 'Present'} onChange={() => handleStatusChange(student.studentId, 'Present')} className="h-4 w-4 text-green-600 focus:ring-green-500" />
                        <span className="ml-2 text-sm font-medium text-gray-700">Present</span>
                      </label>
                      <label className="flex items-center cursor-pointer">
                        <input type="radio" name={`status-${student.studentId}`} checked={attendance[student.studentId] === 'Absent'} onChange={() => handleStatusChange(student.studentId, 'Absent')} className="h-4 w-4 text-red-600 focus:ring-red-500" />
                        <span className="ml-2 text-sm font-medium text-gray-700">Absent</span>
                      </label>
                      <label className="flex items-center cursor-pointer">
                        <input type="radio" name={`status-${student.studentId}`} checked={attendance[student.studentId] === 'Late'} onChange={() => handleStatusChange(student.studentId, 'Late')} className="h-4 w-4 text-yellow-500 focus:ring-yellow-500" />
                        <span className="ml-2 text-sm font-medium text-gray-700">Late</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
              <button type="submit" className="w-full bg-blue-900 text-white font-bold py-3 px-4 rounded hover:bg-blue-800 transition shadow-sm">
                Save Attendance Record
              </button>
            </>
          )}
        </form>
      )}
    </div>
  );
}