'use client';

import { useState, useEffect } from 'react';

interface EnrolledStudent {
  id: string; // This is the enrollment document ID
  studentId: string;
  studentName: string;
  grade: string | null;
}

export default function GradingPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // We will store the drafted grades in a dictionary: { enrollmentId: "A" }
  const [draftGrades, setDraftGrades] = useState<Record<string, string>>({});
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // 1. Fetch the Professor's Assigned Courses on load
  useEffect(() => {
    const fetchCourses = async () => {
      const res = await fetch('/api/teacher/courses');
      if (res.ok) setCourses(await res.json());
    };
    fetchCourses();
  }, []);

  // 2. Fetch the roster whenever a specific course is selected
  useEffect(() => {
    if (!selectedCourse) {
      setStudents([]);
      return;
    }

    const fetchRoster = async () => {
      setLoading(true);
      setMessage({ text: '', type: '' });
      
      const res = await fetch(`/api/teacher/enrollments?courseId=${selectedCourse}`);
      if (res.ok) {
        const roster = await res.json();
        setStudents(roster);
        
        // Pre-fill the draft grades state with any existing grades from the database
        const existingGrades: Record<string, string> = {};
        roster.forEach((s: EnrolledStudent) => {
          if (s.grade) existingGrades[s.id] = s.grade;
        });
        setDraftGrades(existingGrades);
      }
      setLoading(false);
    };

    fetchRoster();
  }, [selectedCourse]);

  // Handle grade selection changes
  const handleGradeChange = (enrollmentId: string, newGrade: string) => {
    setDraftGrades(prev => ({ ...prev, [enrollmentId]: newGrade }));
  };

  // Submit the grades to the backend
  const submitGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Publishing grades...', type: 'info' });

    // Format the data array for our API
    const gradesData = Object.entries(draftGrades).map(([enrollmentId, grade]) => ({
      enrollmentId,
      grade
    }));

    if (gradesData.length === 0) {
      setMessage({ text: 'No grades selected to publish.', type: 'error' });
      return;
    }

    try {
      const res = await fetch('/api/teacher/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: selectedCourse, gradesData }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: data.message, type: 'success' });
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Final Grade Submission</h1>
      <p className="text-gray-600 mb-8">Evaluate your students and publish official university course grades.</p>

      {/* Course Selection Module */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
        <label className="block text-sm font-bold text-gray-700 mb-2">Select Course to Grade</label>
        <select 
          value={selectedCourse} 
          onChange={(e) => setSelectedCourse(e.target.value)} 
          className="w-full md:w-1/2 p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">-- Choose a Course --</option>
          {courses.map(course => (
            <option key={course.id} value={course.id}>{course.courseCode} - {course.courseName}</option>
          ))}
        </select>
      </div>

      {/* Grading Roster Module */}
      {selectedCourse && (
        <form onSubmit={submitGrades} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800">Student Roster</h2>
            <span className="text-sm font-medium text-gray-500">{students.length} Enrolled Students</span>
          </div>
          
          {message.text && (
            <div className={`p-4 rounded mb-6 text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
              {message.text}
            </div>
          )}

          {loading ? (
            <p className="text-center text-gray-500 py-8 animate-pulse font-medium">Loading roster...</p>
          ) : students.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded">
              <p className="text-gray-500 font-medium">No students are enrolled in this course.</p>
            </div>
          ) : (
            <>
              <table className="min-w-full divide-y divide-gray-200 mb-8">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Student Name</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Current Status</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Assign Final Grade</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                        {student.studentName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {student.grade ? (
                          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold">
                            Graded: {student.grade}
                          </span>
                        ) : (
                          <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <select
                          value={draftGrades[student.id] || ''}
                          onChange={(e) => handleGradeChange(student.id, e.target.value)}
                          className="w-32 p-1.5 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500 text-sm font-medium"
                        >
                          <option value="">-- Grade --</option>
                          <option value="A">A (Excellent)</option>
                          <option value="B">B (Good)</option>
                          <option value="C">C (Average)</option>
                          <option value="D">D (Passing)</option>
                          <option value="F">F (Failure)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end border-t border-gray-200 pt-6">
                <button 
                  type="submit" 
                  className="bg-blue-900 text-white font-bold py-3 px-8 rounded hover:bg-blue-800 transition shadow-md"
                >
                  Publish Official Grades
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  );
}