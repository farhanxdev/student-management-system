'use client';

import { useState, useEffect } from 'react';

interface Professor {
  id: string;
  name: string;
}

interface CourseItem {
  id: string;
  courseCode: string;
  courseName: string;
  credits: number;
  professorName: string;
  professorId?: string | null;
}

export default function ManageCoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({ courseCode: '', courseName: '', credits: 3, professorId: '' });
  const [message, setMessage] = useState({ text: '', type: '' });

  // Fetch courses and professors simultaneously
  const fetchData = async () => {
    try {
      setLoading(true);
      const [coursesRes, usersRes] = await Promise.all([
        fetch('/api/admin/courses'), // Pointing to the new API route
        fetch('/api/admin/users')
      ]);

      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        setCourses(coursesData);
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        // Keep the role as 'teacher' in the DB if you haven't changed the auth logic, 
        // but treat them as Professors in this UI.
        const professorList = usersData.filter((u: any) => u.role === 'teacher');
        setProfessors(professorList);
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

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Creating course...', type: 'info' });

    // Find the professor's name to save it with the course
    const selectedProfessor = professors.find(p => p.id === formData.professorId);
    const payload = {
      ...formData,
      professorName: selectedProfessor ? selectedProfessor.name : 'Unassigned'
    };

    try {
      const res = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: 'Course created successfully!', type: 'success' });
        setFormData({ courseCode: '', courseName: '', credits: 3, professorId: '' });
        fetchData(); 
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Manage University Courses</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Create Course Form */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-fit">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Add New Course</h2>
          
          {message.text && (
            <div className={`p-3 rounded mb-4 text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleCreateCourse} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Course Code (e.g., CS-101)</label>
              <input type="text" required value={formData.courseCode} onChange={(e) => setFormData({ ...formData, courseCode: e.target.value.toUpperCase() })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Course Name</label>
              <input type="text" required value={formData.courseName} onChange={(e) => setFormData({ ...formData, courseName: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Credits</label>
              <input type="number" min="1" max="6" required value={formData.credits} onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Assign Professor</label>
              <select value={formData.professorId} onChange={(e) => setFormData({ ...formData, professorId: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500">
                <option value="">-- Unassigned --</option>
                {professors.map(professor => (
                  <option key={professor.id} value={professor.id}>{professor.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="w-full bg-blue-900 text-white font-bold py-2 px-4 rounded hover:bg-blue-800 transition">
              Create Course
            </button>
          </form>
        </div>

        {/* Right Column: Courses Data Table */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Course Catalog</h2>
          
          {loading ? (
            <p className="text-gray-500">Loading courses...</p>
          ) : courses.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No courses created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Credits</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Professor</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {courses.map((course) => (
                    <tr key={course.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{course.courseCode}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{course.courseName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{course.credits}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {course.professorId ? (
                          <span className="bg-purple-100 text-purple-800 px-2 inline-flex text-xs leading-5 font-semibold rounded-full">
                            {course.professorName}
                          </span>
                        ) : (
                          <span className="text-gray-400 italic">TBA</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}