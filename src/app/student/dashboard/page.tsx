'use client';

import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface CourseData {
  id: string;
  courseId: string;
  courseName: string;
  semester: string;
  grade: string | null;
  attendance: {
    present: number;
    absent: number;
    late: number;
  };
}

export default function StudentDashboard() {
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const res = await fetch('/api/student/dashboard');
        if (res.ok) {
          const data = await res.json();
          setCourses(data.courses || []);
        }
      } catch (error) {
        console.error('Failed to fetch student data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentData();
  }, []);

  // --- Calculate Overall GPA ---
  const gradePoints: Record<string, number> = { 'A': 4.0, 'B': 3.0, 'C': 2.0, 'D': 1.0, 'F': 0.0 };
  let totalPoints = 0;
  let gradedCount = 0;

  courses.forEach(course => {
    if (course.grade && gradePoints[course.grade] !== undefined) {
      totalPoints += gradePoints[course.grade];
      gradedCount++;
    }
  });

  const overallGPA = gradedCount > 0 ? (totalPoints / gradedCount).toFixed(2) : 'N/A';

  // --- PDF GENERATION LOGIC ---
  const generateTranscript = () => {
    // 1. Initialize a new PDF document
    const doc = new jsPDF();

    // 2. Add University Header
    doc.setFontSize(22);
    doc.setTextColor(6, 78, 59); // Emerald-900 color to match our theme
    doc.text("University Academic Transcript", 14, 20);

    // 3. Add Sub-header details
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Official Record Generated: ${new Date().toLocaleDateString()}`, 14, 30);
    doc.text(`Cumulative GPA: ${overallGPA}`, 14, 36);
    doc.text(`Total Graded Courses: ${gradedCount}`, 14, 42);

    // 4. Format the database data for the table
    const tableColumns = ["Course Code", "Course Name", "Semester", "Final Grade"];
    const tableRows = courses.map(course => {
      return [
        course.courseName.split(' - ')[0], // Extracts CS-101
        course.courseName.split(' - ')[1] || course.courseName, // Extracts Introduction to CS
        course.semester,
        course.grade || 'Pending'
      ];
    });

    // 5. Generate the Table
    autoTable(doc, {
      head: [tableColumns],
      body: tableRows,
      startY: 50, // Start below the header
      theme: 'striped',
      headStyles: { fillColor: [6, 78, 59] }, // Emerald header row
      styles: { fontSize: 10, cellPadding: 4 },
      alternateRowStyles: { fillColor: [240, 253, 244] } // Light emerald alternating rows
    });

    // 6. Add Footer
    const finalY = (doc as any).lastAutoTable.finalY || 50;
    doc.setFontSize(10);
    doc.text("*** End of Official Transcript ***", 14, finalY + 15);

    // 7. Trigger the download
    doc.save("Official_Academic_Transcript.pdf");
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Student Dashboard</h1>
        <p className="text-gray-600">Welcome to your academic portal. Here is an overview of your current semester.</p>
      </div>

      {/* --- Updated Academic Standing Banner --- */}
      {!loading && courses.length > 0 && (
        <div className="bg-emerald-900 text-white p-6 rounded-lg shadow-md mb-8 flex flex-col md:flex-row justify-between items-center border border-emerald-800">
          <div>
            <h2 className="text-xl font-bold">Academic Standing</h2>
            <p className="text-emerald-100 text-sm mt-1">Based on {gradedCount} graded course(s) this semester.</p>
            
            {/* NEW PDF BUTTON */}
            <button 
              onClick={generateTranscript}
              className="mt-4 bg-emerald-700 hover:bg-emerald-600 border border-emerald-500 text-white font-bold py-2 px-4 rounded transition flex items-center shadow-sm"
            >
              <span className="mr-2">📄</span> Download Official Transcript
            </button>
          </div>
          
          <div className="mt-6 md:mt-0 bg-white text-emerald-900 px-8 py-4 rounded-lg shadow-inner text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">Overall Semester GPA</p>
            <p className="text-5xl font-extrabold">{overallGPA}</p>
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 mb-6">My Enrolled Courses</h2>

        {loading ? (
          <div className="py-12 text-center">
            <p className="text-gray-500 animate-pulse font-medium">Loading your academic records...</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="py-12 text-center bg-gray-50 rounded border border-dashed border-gray-300">
            <p className="text-gray-600 font-medium">You are not currently enrolled in any courses.</p>
            <p className="text-sm text-gray-500 mt-1">Please contact your academic advisor to register for the upcoming semester.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {courses.map((course) => {
              const totalClasses = course.attendance.present + course.attendance.absent + course.attendance.late;
              const attendanceRate = totalClasses === 0 ? 100 : Math.round((course.attendance.present / totalClasses) * 100);

              return (
                <div key={course.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition bg-gray-50 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-emerald-900">{course.courseName}</h3>
                        <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 px-2 py-1 rounded inline-block mt-1">
                          {course.semester}
                        </span>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-xs text-gray-500 uppercase font-bold mb-1">Final Grade</p>
                        {course.grade ? (
                          <span className={`px-3 py-1 text-lg font-bold rounded shadow-sm border 
                            ${course.grade === 'A' || course.grade === 'B' ? 'bg-green-100 text-green-800 border-green-200' : 
                              course.grade === 'C' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 
                              course.grade === 'D' ? 'bg-orange-100 text-orange-800 border-orange-200' : 
                              'bg-red-100 text-red-800 border-red-200'}`}
                          >
                            {course.grade}
                          </span>
                        ) : (
                          <span className="bg-gray-200 text-gray-600 px-3 py-1 rounded text-sm font-medium border border-gray-300">
                            Pending
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="mt-4 border-t pt-4">
                      <h4 className="text-sm font-bold text-gray-700 mb-3">Attendance Summary</h4>
                      <div className="grid grid-cols-3 gap-4 text-center mb-4">
                        <div className="bg-white border border-gray-200 p-2 rounded">
                          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Present</p>
                          <p className="text-xl font-bold text-green-600">{course.attendance.present}</p>
                        </div>
                        <div className="bg-white border border-gray-200 p-2 rounded">
                          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Absent</p>
                          <p className="text-xl font-bold text-red-600">{course.attendance.absent}</p>
                        </div>
                        <div className="bg-white border border-gray-200 p-2 rounded">
                          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Late</p>
                          <p className="text-xl font-bold text-yellow-600">{course.attendance.late}</p>
                        </div>
                      </div>
                      
                      <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                        <div 
                          className={`h-2.5 rounded-full ${attendanceRate >= 80 ? 'bg-green-500' : attendanceRate >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                          style={{ width: `${attendanceRate}%` }}
                        ></div>
                      </div>
                      <p className="text-right text-xs text-gray-500 mt-1 font-medium">{attendanceRate}% Attendance Rate</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}