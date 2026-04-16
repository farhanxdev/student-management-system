'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface Assignment {
  id: string;
  title: string;
  maxScore: number;
}

interface EnrolledStudent {
  id: string; // Enrollment ID
  studentName: string;
  assignmentScores?: Record<string, number>;
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  datePosted: string;
  professorName: string;
}

export default function MasterCourseHubPage() {
  const params = useParams();
  const courseId = params.courseId as string;

  // --- GRADEBOOK STATE ---
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [newAssignment, setNewAssignment] = useState({ title: '', maxScore: 100 });
  const [draftGrades, setDraftGrades] = useState<Record<string, Record<string, string>>>({});
  const [message, setMessage] = useState({ text: '', type: '' });

  // --- ANNOUNCEMENT STATE ---
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newPost, setNewPost] = useState({ title: '', message: '' });
  const [isPosting, setIsPosting] = useState(false);
  const [postMessage, setPostMessage] = useState({ text: '', type: '' });

  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Roster, Assignments, AND Announcements all at once
      const [rosterRes, assignRes, announceRes] = await Promise.all([
        fetch(`/api/teacher/enrollments?courseId=${courseId}`),
        fetch(`/api/teacher/assignments?courseId=${courseId}`),
        fetch(`/api/teacher/announcements?courseId=${courseId}`)
      ]);

      if (rosterRes.ok) setStudents(await rosterRes.json());
      if (assignRes.ok) setAssignments(await assignRes.json());
      if (announceRes.ok) setAnnouncements(await announceRes.json());
    } catch (error) {
      console.error('Failed to fetch course data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) fetchData();
  }, [courseId]);

  // ==========================================
  // 📢 ANNOUNCEMENT LOGIC
  // ==========================================
  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPosting(true);
    setPostMessage({ text: 'Broadcasting to students...', type: 'info' });

    try {
      const res = await fetch('/api/teacher/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          courseName: `Course ${courseId}`, // Can be dynamic if you fetch course details
          ...newPost
        }),
      });

      if (res.ok) {
        setPostMessage({ text: 'Announcement broadcasted successfully!', type: 'success' });
        setNewPost({ title: '', message: '' });
        fetchData(); // Refresh the feed
      } else {
        throw new Error('Failed to post announcement');
      }
    } catch (error: any) {
      setPostMessage({ text: error.message, type: 'error' });
    } finally {
      setIsPosting(false);
    }
  };

  // ==========================================
  // 📊 GRADEBOOK LOGIC
  // ==========================================
  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Creating assignment...', type: 'info' });

    try {
      const res = await fetch('/api/teacher/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId, ...newAssignment }),
      });

      if (res.ok) {
        setMessage({ text: 'Assignment added!', type: 'success' });
        setNewAssignment({ title: '', maxScore: 100 });
        fetchData(); 
      } else {
        throw new Error('Failed to create assignment');
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  const handleGradeInput = (assignmentId: string, enrollmentId: string, value: string) => {
    setDraftGrades(prev => ({
      ...prev,
      [assignmentId]: {
        ...(prev[assignmentId] || {}),
        [enrollmentId]: value
      }
    }));
  };

  const saveGradesForAssignment = async (assignmentId: string) => {
    const gradesToSave = draftGrades[assignmentId];
    if (!gradesToSave) return;

    setMessage({ text: 'Saving grades...', type: 'info' });

    const gradesData = Object.entries(gradesToSave).map(([enrollmentId, score]) => ({
      enrollmentId,
      score: Number(score)
    }));

    try {
      const res = await fetch('/api/teacher/assignments/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId, gradesData }),
      });

      if (res.ok) {
        setMessage({ text: 'Grades saved successfully!', type: 'success' });
        fetchData(); 
        
        setDraftGrades(prev => {
          const newState = { ...prev };
          delete newState[assignmentId];
          return newState;
        });
      }
    } catch (error: any) {
      setMessage({ text: 'Failed to save grades.', type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-12">
      {/* PAGE HEADER */}
      <div>
        <Link href={`/teacher/courses`} className="text-blue-600 hover:underline text-sm mb-2 block">
          &larr; Back to Courses
        </Link>
        <h1 className="text-3xl font-bold text-gray-800">Master Course Hub</h1>
        <p className="text-gray-600">Manage communication and grades for {courseId}</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500 animate-pulse font-medium">Loading course data...</div>
      ) : (
        <>
          {/* ========================================== */}
          {/* SECTION 1: CLASSROOM ANNOUNCEMENTS           */}
          {/* ========================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Editor */}
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                  <span className="mr-2">📢</span> Post Announcement
                </h2>
                
                {postMessage.text && (
                  <div className={`p-3 rounded mb-4 text-sm font-medium ${postMessage.type === 'error' ? 'bg-red-100 text-red-700' : postMessage.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                    {postMessage.text}
                  </div>
                )}

                <form onSubmit={handlePostAnnouncement} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Subject</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g., Room Change Today!" 
                      value={newPost.title}
                      onChange={e => setNewPost({...newPost, title: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Message</label>
                    <textarea 
                      required
                      rows={4}
                      placeholder="Type your announcement here..." 
                      value={newPost.message}
                      onChange={e => setNewPost({...newPost, message: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 text-sm resize-none"
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={isPosting}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded transition disabled:opacity-50 shadow-sm"
                  >
                    {isPosting ? 'Broadcasting...' : 'Publish to Students'}
                  </button>
                </form>
              </div>
            </div>

            {/* Feed */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-bold text-gray-800 mb-2">Recent Broadcasts</h2>
              {announcements.length === 0 ? (
                <div className="bg-gray-50 border border-dashed border-gray-300 p-8 text-center rounded-lg">
                  <p className="text-gray-500 font-medium">No announcements have been posted yet.</p>
                </div>
              ) : (
                <div className="max-h-[350px] overflow-y-auto space-y-4 pr-2">
                  {announcements.map((post) => (
                    <div key={post.id} className="bg-white p-5 rounded-lg shadow-sm border border-l-4 border-l-blue-500 border-gray-200">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-lg text-gray-900">{post.title}</h3>
                        <span className="text-xs font-bold text-gray-400">
                          {new Date(post.datePosted).toLocaleDateString()} at {new Date(post.datePosted).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                      <p className="text-gray-700 text-sm whitespace-pre-wrap leading-relaxed">{post.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <hr className="border-gray-200" />

          {/* ========================================== */}
          {/* SECTION 2: GRANULAR GRADEBOOK                */}
          {/* ========================================== */}
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
              <span className="mr-2">📊</span> Granular Gradebook
            </h2>

            {message.text && (
              <div className={`p-4 rounded mb-6 font-medium text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-800 border border-blue-200'}`}>
                {message.text}
              </div>
            )}

            {/* Add New Assignment Form */}
            <form onSubmit={handleCreateAssignment} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8 flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">New Assignment Title</label>
                <input type="text" required placeholder="e.g., Midterm Exam" value={newAssignment.title} onChange={e => setNewAssignment({...newAssignment, title: e.target.value})} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" />
              </div>
              <div className="w-32">
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Score</label>
                <input type="number" required min="1" value={newAssignment.maxScore} onChange={e => setNewAssignment({...newAssignment, maxScore: Number(e.target.value)})} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" />
              </div>
              <button type="submit" className="bg-blue-900 text-white font-bold py-2 px-6 rounded hover:bg-blue-800 transition shadow-sm h-[42px]">
                + Add Column
              </button>
            </form>

            {/* The Interactive Matrix */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50 border-r border-gray-200">
                      Student Name
                    </th>
                    {assignments.map(assignment => (
                      <th key={assignment.id} className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider border-r border-gray-200 bg-blue-50">
                        <div className="mb-1">{assignment.title}</div>
                        <div className="text-gray-500 font-normal">Out of {assignment.maxScore}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map(student => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 sticky left-0 bg-white border-r border-gray-200 z-10 hover:bg-gray-50">
                        {student.studentName}
                      </td>
                      {assignments.map(assignment => {
                        const savedScore = student.assignmentScores?.[assignment.id];
                        const currentDisplayValue = draftGrades[assignment.id]?.[student.id] ?? (savedScore !== undefined ? String(savedScore) : '');

                        return (
                          <td key={assignment.id} className="px-6 py-4 whitespace-nowrap border-r border-gray-100 text-center">
                            <input
                              type="number"
                              min="0"
                              max={assignment.maxScore}
                              value={currentDisplayValue}
                              onChange={(e) => handleGradeInput(assignment.id, student.id, e.target.value)}
                              className="w-20 p-1 text-center border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                              placeholder="-"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  
                  {/* Save Buttons Row */}
                  {assignments.length > 0 && students.length > 0 && (
                    <tr className="bg-gray-50">
                      <td className="px-6 py-4 font-medium text-right text-gray-500 text-sm sticky left-0 bg-gray-50 border-r border-gray-200">
                        Batch Actions &rarr;
                      </td>
                      {assignments.map(assignment => (
                        <td key={assignment.id} className="px-6 py-4 text-center border-r border-gray-200">
                          <button 
                            onClick={() => saveGradesForAssignment(assignment.id)}
                            disabled={!draftGrades[assignment.id]}
                            className={`text-xs font-bold py-2 px-3 rounded transition-colors w-full
                              ${draftGrades[assignment.id] 
                                ? 'bg-green-600 text-white hover:bg-green-700 shadow-sm' 
                                : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                          >
                            Save Column
                          </button>
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}