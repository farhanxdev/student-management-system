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

export default function GranularGradebookPage() {
  const params = useParams();
  const courseId = params.courseId as string;

  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  
  // State for adding a new assignment
  const [newAssignment, setNewAssignment] = useState({ title: '', maxScore: 100 });
  const [draftGrades, setDraftGrades] = useState<Record<string, Record<string, string>>>({}); // { assignId: { enrollId: "85" } }
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rosterRes, assignRes] = await Promise.all([
        fetch(`/api/teacher/enrollments?courseId=${courseId}`),
        fetch(`/api/teacher/assignments?courseId=${courseId}`)
      ]);

      if (rosterRes.ok) setStudents(await rosterRes.json());
      if (assignRes.ok) setAssignments(await assignRes.json());
    } catch (error) {
      console.error('Failed to fetch gradebook data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) fetchData();
  }, [courseId]);

  // Create a new Assignment column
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
        fetchData(); // Refresh the grid
      } else {
        throw new Error('Failed to create assignment');
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  // Handle typing a grade into the grid
  const handleGradeInput = (assignmentId: string, enrollmentId: string, value: string) => {
    setDraftGrades(prev => ({
      ...prev,
      [assignmentId]: {
        ...(prev[assignmentId] || {}),
        [enrollmentId]: value
      }
    }));
  };

  // Save an entire column of grades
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
        fetchData(); // Refresh to lock in the saved grades
        
        // Clear the draft state for this assignment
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
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <Link href={`/teacher/courses/${courseId}`} className="text-blue-600 hover:underline text-sm mb-2 block">
            &larr; Back to Course Roster
          </Link>
          <h1 className="text-3xl font-bold text-gray-800">Granular Gradebook</h1>
        </div>
      </div>

      {message.text && (
        <div className={`p-4 rounded mb-6 font-medium text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-800 border border-blue-200'}`}>
          {message.text}
        </div>
      )}

      {/* Add New Assignment Form */}
      <form onSubmit={handleCreateAssignment} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">New Assignment Title</label>
          <input type="text" required placeholder="e.g., Midterm Exam" value={newAssignment.title} onChange={e => setNewAssignment({...newAssignment, title: e.target.value})} className="w-full p-2 border border-gray-300 rounded" />
        </div>
        <div className="w-32">
          <label className="block text-sm font-medium text-gray-700 mb-1">Max Score</label>
          <input type="number" required min="1" value={newAssignment.maxScore} onChange={e => setNewAssignment({...newAssignment, maxScore: Number(e.target.value)})} className="w-full p-2 border border-gray-300 rounded" />
        </div>
        <button type="submit" className="bg-blue-900 text-white font-bold py-2 px-6 rounded hover:bg-blue-800 transition">
          + Add Column
        </button>
      </form>

      {/* The Interactive Matrix */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
        {loading ? (
          <p className="p-12 text-center text-gray-500 animate-pulse">Loading gradebook...</p>
        ) : (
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
                    // Check if a draft grade exists, otherwise check if a saved grade exists in DB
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
              {assignments.length > 0 && (
                <tr className="bg-gray-50">
                  <td className="px-6 py-4 font-medium text-right text-gray-500 text-sm sticky left-0 bg-gray-50 border-r border-gray-200">
                    Batch Actions &rarr;
                  </td>
                  {assignments.map(assignment => (
                    <td key={assignment.id} className="px-6 py-4 text-center border-r border-gray-200">
                      <button 
                        onClick={() => saveGradesForAssignment(assignment.id)}
                        disabled={!draftGrades[assignment.id]}
                        className={`text-xs font-bold py-1.5 px-3 rounded transition-colors w-full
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
        )}
      </div>
    </div>
  );
}