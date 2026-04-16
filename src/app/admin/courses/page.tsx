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
  program?: string;
  prerequisites?: string[];
}

// The Academic Structure for tagging courses
const academicStructure: Record<string, string[]> = {
  "Faculty of Computing & IT": ["BSc Software Engineering", "BSc Computer Science", "BSc Data Science", "BSc Cybersecurity"],
  "Faculty of Business & Law": ["BBA Accounting", "BBA Finance", "BBA Marketing", "LLB Law"],
  "Faculty of Engineering": ["BEng Mechanical", "BEng Civil", "BEng Electrical & Electronics"],
};

export default function ManageCoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Added faculty, program, and prerequisites to the state
  const [formData, setFormData] = useState({ 
    courseCode: '', 
    courseName: '', 
    credits: 3, 
    professorId: '',
    faculty: '',
    program: '',
    prerequisites: ''
  });
  
  const [message, setMessage] = useState({ text: '', type: '' });

  // Fetch courses and professors simultaneously
  const fetchData = async () => {
    try {
      setLoading(true);
      const [coursesRes, usersRes] = await Promise.all([
        fetch('/api/admin/courses'),
        fetch('/api/admin/users')
      ]);

      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        setCourses(coursesData);
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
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

    const selectedProfessor = professors.find(p => p.id === formData.professorId);
    
    const payload = {
      ...formData,
      professorName: selectedProfessor ? selectedProfessor.name : 'Unassigned',
      // Send the prerequisites string to the API, which will convert it to an array
      prerequisites: formData.prerequisites 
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
        // Reset all fields
        setFormData({ 
          courseCode: '', courseName: '', credits: 3, professorId: '', 
          faculty: '', program: '', prerequisites: '' 
        });
        fetchData(); 
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Manage University Courses</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Create Course Form */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-fit">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Add New Course</h2>
          
          {message.text && (
            <div className={`p-3 rounded mb-4 text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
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

            {/* --- NEW: Prerequisites Input --- */}
            <div className="pt-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Prerequisites (Optional)</label>
              <input 
                type="text" 
                placeholder="e.g., CS-101, ENG-102" 
                value={formData.prerequisites} 
                onChange={e => setFormData({...formData, prerequisites: e.target.value})} 
                className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 text-sm" 
              />
              <p className="text-xs text-gray-500 mt-1">Separate multiple course codes with commas.</p>
            </div>

            {/* --- NEW: Program Tagging Dropdowns --- */}
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3 mt-4">
              <p className="text-xs font-bold text-gray-600 uppercase tracking-wider">Tag to Academic Program</p>
              <div>
                <select 
                  value={formData.faculty} 
                  onChange={e => setFormData({...formData, faculty: e.target.value, program: ''})} 
                  className="w-full p-2 border border-gray-300 rounded text-sm mb-2 focus:ring-blue-500"
                >
                  <option value="">General Elective (No Faculty)</option>
                  {Object.keys(academicStructure).map(fac => <option key={fac} value={fac}>{fac}</option>)}
                </select>
                <select 
                  value={formData.program} 
                  onChange={e => setFormData({...formData, program: e.target.value})} 
                  disabled={!formData.faculty} 
                  className="w-full p-2 border border-gray-300 rounded text-sm disabled:bg-gray-200 focus:ring-blue-500"
                >
                  <option value="">General Elective (All Programs)</option>
                  {formData.faculty && academicStructure[formData.faculty].map(prog => <option key={prog} value={prog}>{prog}</option>)}
                </select>
              </div>
            </div>

            <button type="submit" className="w-full bg-blue-900 text-white font-bold py-3 px-4 rounded hover:bg-blue-800 transition mt-4 shadow-sm">
              Create Course
            </button>
          </form>
        </div>

        {/* Right Column: Courses Data Table */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Course Catalog</h2>
          
          {loading ? (
            <p className="text-gray-500 animate-pulse">Loading courses...</p>
          ) : courses.length === 0 ? (
            <p className="text-gray-500 text-center py-8 bg-gray-50 rounded border border-dashed border-gray-200">No courses created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Course</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Professor</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Program & Prereqs</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {courses.map((course) => (
                    <tr key={course.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900 flex items-center">
                          {course.courseCode}
                          <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px]">{course.credits} Cr</span>
                        </div>
                        <div className="text-sm text-gray-600">{course.courseName}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {course.professorId ? (
                          <span className="bg-purple-100 text-purple-800 px-2.5 py-1 inline-flex text-xs font-bold rounded-full border border-purple-200">
                            👨‍🏫 {course.professorName}
                          </span>
                        ) : (
                          <span className="text-gray-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {/* Display the tagged Program */}
                        <div className="mb-1">
                          <span className={`px-2 py-0.5 text-xs font-bold rounded ${course.program === 'General Elective' ? 'bg-gray-100 text-gray-600' : 'bg-blue-50 text-blue-700 border border-blue-100'}`}>
                            {course.program || 'General Elective'}
                          </span>
                        </div>
                        {/* Display the Prerequisites if they exist */}
                        {course.prerequisites && course.prerequisites.length > 0 && (
                          <div className="text-[10px] mt-2">
                            <span className="font-bold text-gray-400 uppercase tracking-wider">Requires:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {course.prerequisites.map(prereq => (
                                <span key={prereq} className="bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded font-bold">
                                  {prereq}
                                </span>
                              ))}
                            </div>
                          </div>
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