'use client';

import { useState, useEffect } from 'react';

interface User {
  id: string;
  name: string;
  role: string;
}

interface Course {
  id: string;
  courseCode: string;
  courseName: string;
}

export default function CourseEnrollmentPage() {
  const [students, setStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Notice we removed courseId from formData and added selectedCourses array
  const [formData, setFormData] = useState({ studentId: '', semester: 'Fall 2026' });
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  
  const [message, setMessage] = useState({ text: '', type: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, coursesRes] = await Promise.all([
        fetch('/api/admin/users'),
        fetch('/api/admin/courses')
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setStudents(usersData.filter((u: any) => u.role === 'student'));
      }

      if (coursesRes.ok) {
        setCourses(await coursesRes.json());
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle checking/unchecking boxes
  const toggleCourse = (courseId: string) => {
    setSelectedCourses(prev => 
      prev.includes(courseId) 
        ? prev.filter(id => id !== courseId) // Remove if already checked
        : [...prev, courseId] // Add if unchecked
    );
  };

  const handleEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Processing enrollment...', type: 'info' });

    if (selectedCourses.length === 0) {
      setMessage({ text: 'Please select at least one course.', type: 'error' });
      return;
    }

    const selectedStudent = students.find(s => s.id === formData.studentId);
    
    // Format the array of courses for our new API payload
    const coursesPayload = courses
      .filter(c => selectedCourses.includes(c.id))
      .map(c => ({
        courseId: c.id,
        courseName: `${c.courseCode} - ${c.courseName}`
      }));

    const payload = {
      studentId: formData.studentId,
      studentName: selectedStudent ? selectedStudent.name : 'Unknown Student',
      semester: formData.semester,
      courses: coursesPayload
    };

    try {
      const res = await fetch('/api/admin/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: data.message, type: 'success' });
        // Reset the selections but keep the student/semester for rapid data entry
        setSelectedCourses([]); 
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Batch Course Enrollment</h1>
      <p className="text-gray-600 mb-8">Enroll a student into multiple courses simultaneously for the upcoming semester.</p>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        {message.text && (
          <div className={`p-3 rounded mb-4 text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
            {message.text}
          </div>
        )}

        {loading ? (
          <p className="text-gray-500">Loading university data...</p>
        ) : (
          <form onSubmit={handleEnrollment} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
                <select required value={formData.studentId} onChange={(e) => setFormData({ ...formData, studentId: e.target.value })} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500">
                  <option value="">-- Choose a Student --</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>{student.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Academic Semester</label>
                <select required value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: e.target.value })} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500">
                  <option value="Fall 2026">Fall 2026</option>
                  <option value="Spring 2027">Spring 2027</option>
                  <option value="Summer 2027">Summer 2027</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-3">Select Courses (Check all that apply)</label>
                
                {/* The new Checkbox Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 p-4 border border-gray-200 rounded-lg max-h-60 overflow-y-auto">
                  {courses.length === 0 ? (
                    <p className="text-gray-500 text-sm">No courses available. Please create courses first.</p>
                  ) : (
                    courses.map(course => (
                      <label key={course.id} className="flex items-center space-x-3 p-2 hover:bg-gray-100 rounded cursor-pointer transition">
                        <input 
                          type="checkbox" 
                          checked={selectedCourses.includes(course.id)}
                          onChange={() => toggleCourse(course.id)}
                          className="h-5 w-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        />
                        <span className="text-gray-800 text-sm font-medium">
                          {course.courseCode} - {course.courseName}
                        </span>
                      </label>
                    ))
                  )}
                </div>

              </div>
            </div>

            <button type="submit" className="w-full bg-blue-900 text-white font-bold py-3 px-4 rounded hover:bg-blue-800 transition shadow-sm">
              Process Batch Enrollment
            </button>
          </form>
        )}
      </div>
    </div>
  );
}