'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Assignment { id: string; title: string; maxScore: number; }
interface EnrolledStudent { id: string; studentName: string; assignmentScores?: Record<string, number>; }

export default function GradebookTab() {
  const params = useParams();
  const courseId = params.courseId as string;

  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [newAssignment, setNewAssignment] = useState({ title: '', maxScore: 100 });
  const [draftGrades, setDraftGrades] = useState<Record<string, Record<string, string>>>({});
  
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
      console.error('Failed to fetch gradebook:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) fetchData();
  }, [courseId]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Creating column...', type: 'info' });
    try {
      const res = await fetch('/api/teacher/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId, ...newAssignment }),
      });
      if (res.ok) {
        setMessage({ text: 'Column added!', type: 'success' });
        setNewAssignment({ title: '', maxScore: 100 });
        fetchData(); 
      } else throw new Error('Failed to create assignment');
    } catch (error: any) { setMessage({ text: error.message, type: 'error' }); }
  };

  const handleGradeInput = (assignmentId: string, enrollmentId: string, value: string) => {
    setDraftGrades(prev => ({ ...prev, [assignmentId]: { ...(prev[assignmentId] || {}), [enrollmentId]: value } }));
  };

  const saveGradesForAssignment = async (assignmentId: string) => {
    const gradesToSave = draftGrades[assignmentId];
    if (!gradesToSave) return;
    setMessage({ text: 'Saving grades...', type: 'info' });

    const gradesData = Object.entries(gradesToSave).map(([enrollmentId, score]) => ({ enrollmentId, score: Number(score) }));

    try {
      const res = await fetch('/api/teacher/assignments/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId, gradesData }),
      });
      if (res.ok) {
        setMessage({ text: 'Grades saved!', type: 'success' });
        fetchData(); 
        setDraftGrades(prev => { const newState = { ...prev }; delete newState[assignmentId]; return newState; });
      }
    } catch (error: any) { setMessage({ text: 'Failed to save grades.', type: 'error' }); }
  };

  const handleExportCSV = () => {
    const headers = ['Student Name', ...assignments.map(a => a.title)];
    const csvRows = students.map(student => {
      const rowData = [ `"${student.studentName}"`, ...assignments.map(assignment => `"${student.assignmentScores?.[assignment.id] ?? '-'}"`) ];
      return rowData.join(',');
    });
    const csvString = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Grades_${courseId}.csv`;
    link.click();
  };

  if (loading) return <div className="py-12 text-center text-gray-500 animate-pulse font-medium">Loading grading matrix...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Student Roster & Grades</h2>
        <button onClick={handleExportCSV} disabled={students.length === 0} className="bg-green-700 hover:bg-green-800 text-white text-sm font-bold py-2 px-4 rounded shadow-sm disabled:opacity-50">
          📄 Export CSV
        </button>
      </div>

      {message.text && (
        <div className={`p-4 rounded font-medium text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-800'}`}>
          {message.text}
        </div>
      )}

      {/* Assignment Creator */}
      <form onSubmit={handleCreateAssignment} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-sm font-bold text-gray-700 mb-1">New Assignment Title</label>
          <input type="text" required value={newAssignment.title} onChange={e => setNewAssignment({...newAssignment, title: e.target.value})} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" placeholder="e.g. Midterm" />
        </div>
        <div className="w-32">
          <label className="block text-sm font-bold text-gray-700 mb-1">Max Score</label>
          <input type="number" required min="1" value={newAssignment.maxScore} onChange={e => setNewAssignment({...newAssignment, maxScore: Number(e.target.value)})} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" />
        </div>
        <button type="submit" className="bg-blue-900 text-white font-bold py-2 px-6 rounded hover:bg-blue-800 h-[42px]">+ Add Column</button>
      </form>

      {/* Matrix Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase sticky left-0 bg-gray-50 border-r border-gray-200 z-20">Student Name</th>
              {assignments.map(a => (
                <th key={a.id} className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase border-r border-gray-200 bg-blue-50">
                  <div className="mb-1">{a.title}</div><div className="text-gray-500 font-normal">Out of {a.maxScore}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {students.map(s => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 sticky left-0 bg-white border-r border-gray-200 z-10">{s.studentName}</td>
                {assignments.map(a => {
                  const val = draftGrades[a.id]?.[s.id] ?? (s.assignmentScores?.[a.id] !== undefined ? String(s.assignmentScores[a.id]) : '');
                  return (
                    <td key={a.id} className="px-6 py-4 whitespace-nowrap border-r border-gray-100 text-center">
                      <input type="number" min="0" max={a.maxScore} value={val} onChange={e => handleGradeInput(a.id, s.id, e.target.value)} className="w-20 p-1.5 text-center border border-gray-300 rounded focus:ring-blue-500" placeholder="-" />
                    </td>
                  );
                })}
              </tr>
            ))}
            
            {/* Batch Actions Row */}
            {assignments.length > 0 && students.length > 0 && (
              <tr className="bg-gray-50">
                <td className="px-6 py-4 font-bold text-right text-gray-500 text-sm sticky left-0 bg-gray-50 border-r border-gray-200 z-10">Batch Actions &rarr;</td>
                {assignments.map(a => (
                  <td key={a.id} className="px-6 py-4 text-center border-r border-gray-200">
                    <button onClick={() => saveGradesForAssignment(a.id)} disabled={!draftGrades[a.id]} className={`text-xs font-bold py-2 px-3 w-full rounded ${draftGrades[a.id] ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-400'}`}>Save</button>
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}