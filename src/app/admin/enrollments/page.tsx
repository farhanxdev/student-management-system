'use client';

import { useState, useEffect } from 'react';

export default function ManageEnrollmentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });

  // Assume this comes from your new settings API, or default it for now
  const currentSemester = "Fall 2026"; 

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, coursesRes] = await Promise.all([
          fetch('/api/admin/users'),
          fetch('/api/admin/courses')
        ]);
        
        if (usersRes.ok) {
          const users = await usersRes.json();
          setStudents(users.filter((u: any) => u.role === 'student'));
        }
        if (coursesRes.ok) setCourses(await coursesRes.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Processing enrollment...', type: 'info' });

    const studentData = students.find(s => s.id === selectedStudent);
    const courseData = courses.find(c => c.id === selectedCourse);

    try {
      // NOTE: Reusing the student's self-registration API because it handles the DB logic perfectly!
      const res = await fetch('/api/student/registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // We temporarily pass the admin's chosen student ID as if the student requested it
        // (You may need a dedicated Admin API for this if your JWT check blocks it, 
        // but typically Admin routes just write to the 'enrollments' collection directly)
      });
      
      // Assuming you have an Admin Enrollment API at /api/admin/enrollments:
      const adminRes = await fetch('/api/admin/enrollments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              studentId: studentData.id,
              studentName: studentData.name,
              courseId: courseData.id,
              courseName: `${courseData.courseCode} - ${courseData.courseName}`,
              semester: currentSemester
          })
      });

      if (adminRes.ok) {
        setMessage({ text: 'Successfully enrolled student!', type: 'success' });
        setSelectedStudent('');
        setSelectedCourse('');
      } else {
        const data = await adminRes.json();
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Manual Enrollment Tool</h1>

      <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold mb-6 text-gray-800 border-b pb-4">Enroll a Student</h2>
        
        {message.text && (
          <div className={`p-4 rounded mb-6 text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
            {message.text}
          </div>
        )}

        {loading ? (
          <p className="text-gray-500 animate-pulse">Loading university database...</p>
        ) : (
          <form onSubmit={handleEnrollment} className="space-y-6">
            
            {/* Student Selection (Now shows Program!) */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">1. Select Student</label>
              <select required value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)} className="w-full p-3 border border-gray-300 rounded focus:ring-emerald-500 font-medium">
                <option value="">-- Choose a Student --</option>
                {students.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.name} • {student.program || 'Undeclared'}
                  </option>
                ))}
              </select>
            </div>

            {/* Course Selection (Now shows Program!) */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">2. Select Course</label>
              <select required value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} className="w-full p-3 border border-gray-300 rounded focus:ring-emerald-500 font-medium">
                <option value="">-- Choose a Course --</option>
                {courses.map(course => (
                  <option key={course.id} value={course.id}>
                    {course.courseCode} ({course.courseName}) • Tag: {course.program || 'General'}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <button type="submit" disabled={!selectedStudent || !selectedCourse} className="w-full bg-gray-900 text-white font-bold py-3 px-4 rounded hover:bg-gray-800 transition disabled:opacity-50">
                Process Official Enrollment
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}