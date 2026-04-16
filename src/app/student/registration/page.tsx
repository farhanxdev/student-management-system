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
  program?: string;
  prerequisites?: string[]; // Prerequisite property included
}

// The same Academic Structure used in the Admin panel
const allPrograms = [
  "BSc Software Engineering", "BSc Computer Science", "BSc Data Science", "BSc Cybersecurity",
  "BBA Accounting", "BBA Finance", "BBA Marketing", "LLB Law",
  "BEng Mechanical", "BEng Civil", "BEng Electrical & Electronics"
];

export default function CourseRegistrationPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);
  const [passedCodes, setPassedCodes] = useState<string[]>([]); // NEW: State for passed courses
  const [studentProgram, setStudentProgram] = useState('Undeclared');
  
  // State for the active filter
  const [activeFilter, setActiveFilter] = useState('All'); 
  
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [message, setMessage] = useState({ text: '', type: '' });

  const currentSemester = "Fall 2026";

  const fetchCatalog = async () => {
    try {
      const res = await fetch('/api/student/registration');
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses);
        setEnrolledIds(data.enrolledCourseIds);
        setPassedCodes(data.passedCourseCodes || []); // Catch the passed codes from the updated API
        
        // Set the student's program and automatically filter by it!
        const program = data.studentProfile?.program || 'Undeclared';
        setStudentProgram(program);
        if (program !== 'Undeclared') {
          setActiveFilter(program);
        }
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


 // ⭐️ THE FILTERING LOGIC ⭐️
  const filteredCourses = courses.filter(course => {
    // 1. If they select "All", show everything
    if (activeFilter === 'All') return true;
    
    // 2. THE FIX: Always show "General Elective" courses alongside their program!
    // This ensures foundational courses with no specific major are always visible to everyone.
    if (!course.program || course.program === 'General Elective') return true; 

    // 3. Otherwise, only show courses that strictly match the selected filter
    return course.program === activeFilter;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Course Registration</h1>
          <p className="text-gray-600">Browse the university catalog and register for your {currentSemester} classes.</p>
        </div>

        {/* ⭐️ THE SMART FILTER DROPDOWN ⭐️ */}
        <div className="w-full md:w-72">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Filter Catalog</label>
          <select 
            value={activeFilter} 
            onChange={(e) => setActiveFilter(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded focus:ring-emerald-500 font-medium text-gray-800 shadow-sm"
          >
            <option value="All">All University Courses</option>
            <optgroup label="Your Program">
              <option value={studentProgram}>{studentProgram} (Recommended)</option>
            </optgroup>
            <optgroup label="Other Programs">
              {allPrograms.filter(p => p !== studentProgram).map(prog => (
                <option key={prog} value={prog}>{prog}</option>
              ))}
            </optgroup>
          </select>
        </div>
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
      ) : filteredCourses.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-lg border border-dashed border-gray-300 shadow-sm">
          <div className="text-4xl mb-3">🔍</div>
          <h3 className="text-lg font-bold text-gray-800">No courses found</h3>
          <p className="text-gray-500 mt-1">There are currently no courses assigned to the <strong>{activeFilter}</strong> program.</p>
          {activeFilter !== 'All' && (
            <button onClick={() => setActiveFilter('All')} className="mt-4 text-emerald-600 font-medium hover:underline">
              View All Courses Instead
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map(course => {
            const isEnrolled = enrolledIds.includes(course.id);
            const isProcessing = processingId === course.id;

            // PREREQUISITE CHECK LOGIC
            const prereqs = course.prerequisites || [];
            const missingPrereqs = prereqs.filter(p => !passedCodes.includes(p));
            const isLocked = missingPrereqs.length > 0;

            return (
              <div key={course.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-bold text-emerald-900">{course.courseCode}</h3>
                    <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-1 rounded">
                      {course.credits || 3} Credits
                    </span>
                  </div>
                  <p className="font-medium text-gray-800 mb-2">{course.courseName}</p>
                  
                  {/* Show which program this course belongs to */}
                  <div className="mb-4">
                    <span className="bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded border border-blue-100">
                      {course.program || 'General Elective'}
                    </span>
                  </div>

                  {/* Highlight Prerequisites if they exist */}
                  {prereqs.length > 0 && (
                    <div className="mb-4">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Requires Completion Of:</p>
                      <div className="flex gap-1 flex-wrap">
                        {prereqs.map(p => (
                          <span key={p} className={`text-xs px-2 py-1 rounded font-bold border ${passedCodes.includes(p) ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                            {passedCodes.includes(p) ? '✓' : '🔒'} {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-2 text-sm text-gray-600 mb-6">
                    <p className="flex items-center"><span className="w-5">👨‍🏫</span> {course.professorName || 'TBA'}</p>
                    <p className="flex items-center"><span className="w-5">📅</span> {course.meetingDays || 'TBA'} • {course.meetingTime || 'TBA'}</p>
                    <p className="flex items-center"><span className="w-5">📍</span> {course.location || 'TBA'}</p>
                  </div>
                </div>

                {/* DYNAMIC BUTTON RENDER */}
                {isEnrolled ? (
                  <button disabled className="w-full py-2.5 rounded font-bold bg-gray-100 text-gray-500 cursor-not-allowed border border-gray-200 shadow-sm">
                    ✓ Enrolled
                  </button>
                ) : isLocked ? (
                  <button disabled className="w-full py-2.5 rounded font-bold bg-red-50 text-red-600 cursor-not-allowed border border-red-200 shadow-sm">
                    🔒 Prerequisites Not Met
                  </button>
                ) : (
                  <button
                    onClick={() => handleEnroll(course)}
                    disabled={isProcessing}
                    className={`w-full py-2.5 rounded font-bold transition shadow-sm text-white ${isProcessing ? 'bg-emerald-400 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                  >
                    {isProcessing ? 'Processing...' : 'Enroll Now'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}