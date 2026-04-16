'use client';

import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Link from 'next/link';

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

// NEW: Announcement Interface
interface Announcement {
  id: string;
  courseId: string;
  courseName: string;
  title: string;
  message: string;
  datePosted: string;
  professorName: string;
}

export default function StudentDashboard() {
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]); // Added announcements state
  const [profile, setProfile] = useState<any>(null); 
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const res = await fetch('/api/student/dashboard');
        if (res.ok) {
          const data = await res.json();
          setCourses(data.courses || []);
          setAnnouncements(data.announcements || []); // Catching the announcements!
          setProfile(data.studentProfile);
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
    const doc = new jsPDF();

    // University Header
    doc.setFontSize(22);
    doc.setTextColor(6, 78, 59);
    doc.text("University Academic Transcript", 14, 20);

    // Sub-header details
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Student Name: ${profile?.name || 'Official Record'}`, 14, 30);
    doc.text(`Program: ${profile?.program || 'Undeclared'}`, 14, 36);
    doc.text(`Cumulative GPA: ${overallGPA}`, 14, 42);
    doc.text(`Total Graded Courses: ${gradedCount}`, 14, 48);

    // Format the database data for the table
    const tableColumns = ["Course Code", "Course Name", "Semester", "Final Grade"];
    const tableRows = courses.map(course => {
      return [
        course.courseName.split(' - ')[0], 
        course.courseName.split(' - ')[1] || course.courseName, 
        course.semester,
        course.grade || 'Pending'
      ];
    });

    // Generate the Table
    autoTable(doc, {
      head: [tableColumns],
      body: tableRows,
      startY: 56, 
      theme: 'striped',
      headStyles: { fillColor: [6, 78, 59] }, 
      styles: { fontSize: 10, cellPadding: 4 },
      alternateRowStyles: { fillColor: [240, 253, 244] } 
    });

    // Add Footer
    const finalY = (doc as any).lastAutoTable.finalY || 56;
    doc.setFontSize(10);
    doc.text("*** End of Official Transcript ***", 14, finalY + 15);

    // Trigger the download
    doc.save(`${profile?.name?.replace(/\s+/g, '_') || 'Student'}_Transcript.pdf`);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-1">
          Welcome, {profile?.name || 'Student'}
        </h1>
        
        {/* THE NEW ACADEMIC IDENTITY BADGES */}
        {profile && (
          <div className="flex items-center gap-2 mt-2 mb-4 flex-wrap">
            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full border border-emerald-200 shadow-sm">
              🏛️ {profile.faculty}
            </span>
            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full border border-blue-200 shadow-sm">
              🎓 {profile.program}
            </span>
          </div>
        )}
        
        <p className="text-gray-600">Here is an overview of your current academic semester.</p>
      </div>

      {/* 📢 SYSTEM & COURSE ANNOUNCEMENTS */}
      {!loading && announcements.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
            <span className="mr-2">🔔</span> Recent Announcements
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {announcements.slice(0, 4).map(post => ( // Only show top 4 to keep UI clean
              <div key={post.id} className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-yellow-400"></div>
                <div className="flex justify-between items-start mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-800 bg-yellow-200 px-2 py-0.5 rounded shadow-sm">
                    {post.courseName.split(' - ')[0] || 'Course Update'}
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    {new Date(post.datePosted).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 mt-2">{post.title}</h3>
                <p className="text-sm text-gray-700 mt-1 line-clamp-2">{post.message}</p>
                <p className="text-xs text-gray-500 mt-3 italic font-medium">- Posted by {post.professorName}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Academic Standing Banner */}
      {!loading && courses.length > 0 && (
        <div className="bg-emerald-900 text-white p-6 rounded-lg shadow-md mb-8 flex flex-col md:flex-row justify-between items-center border border-emerald-800">
          <div>
            <h2 className="text-xl font-bold">Academic Standing</h2>
            <p className="text-emerald-100 text-sm mt-1">Based on {gradedCount} graded course(s) this semester.</p>
            
            {/* PDF BUTTON */}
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

      {/* Courses Grid */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 mb-6">My Enrolled Courses</h2>

        {loading ? (
          <div className="py-12 text-center">
            <p className="text-gray-500 animate-pulse font-medium">Loading your academic records...</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="py-12 text-center bg-gray-50 rounded border border-dashed border-gray-300">
            <p className="text-gray-600 font-medium text-lg">You are not currently enrolled in any courses.</p>
            <p className="text-sm text-gray-500 mt-2 mb-4">Use the Course Registration portal to build your schedule.</p>
            <Link href="/student/registration" className="bg-emerald-600 text-white font-bold py-2 px-6 rounded hover:bg-emerald-700 transition shadow-sm inline-block">
              Register for Classes
            </Link>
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
                        <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 px-2 py-1 rounded inline-block mt-1 border border-emerald-200 shadow-sm">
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
                    
                    <div className="mt-4 border-t pt-4 border-gray-200">
                      <h4 className="text-sm font-bold text-gray-700 mb-3">Attendance Summary</h4>
                      <div className="grid grid-cols-3 gap-4 text-center mb-4">
                        <div className="bg-white border border-gray-200 p-2 rounded shadow-sm">
                          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Present</p>
                          <p className="text-xl font-bold text-green-600">{course.attendance.present}</p>
                        </div>
                        <div className="bg-white border border-gray-200 p-2 rounded shadow-sm">
                          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Absent</p>
                          <p className="text-xl font-bold text-red-600">{course.attendance.absent}</p>
                        </div>
                        <div className="bg-white border border-gray-200 p-2 rounded shadow-sm">
                          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Late</p>
                          <p className="text-xl font-bold text-yellow-600">{course.attendance.late}</p>
                        </div>
                      </div>
                      
                      <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                        <div 
                          className={`h-2.5 rounded-full shadow-inner ${attendanceRate >= 80 ? 'bg-green-500' : attendanceRate >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`} 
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