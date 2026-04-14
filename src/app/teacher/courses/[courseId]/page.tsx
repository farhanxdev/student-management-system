'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function CourseRosterPage() {
    const params = useParams();
    const courseId = params.courseId as string;

    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // New state for the schedule form
    const [scheduleData, setScheduleData] = useState({ meetingDays: '', meetingTime: '', location: '' });
    const [scheduleMessage, setScheduleMessage] = useState({ text: '', type: '' });

    useEffect(() => {
        const fetchStudents = async () => {
            try {
                const res = await fetch(`/api/teacher/enrollments?courseId=${courseId}`);
                if (res.ok) setStudents(await res.json());
            } catch (error) {
                console.error('Failed to fetch students:', error);
            } finally {
                setLoading(false);
            }
        };

        if (courseId) fetchStudents();
    }, [courseId]);

    // Handle saving the schedule to the database
    const handleUpdateSchedule = async (e: React.FormEvent) => {
        e.preventDefault();
        setScheduleMessage({ text: 'Updating schedule...', type: 'info' });

        try {
            const res = await fetch('/api/teacher/courses/schedule', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ courseId, ...scheduleData }),
            });

            const data = await res.json();
            if (res.ok) {
                setScheduleMessage({ text: data.message, type: 'success' });
            } else {
                throw new Error(data.error);
            }
        } catch (error: any) {
            setScheduleMessage({ text: error.message, type: 'error' });
        }
    };

    return (
        <div className="p-8 max-w-5xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <Link href="/teacher/courses" className="text-blue-600 hover:underline text-sm mb-2 block">
                        &larr; Back to My Courses
                    </Link>
                    <h1 className="text-3xl font-bold text-gray-800">Course Management</h1>
                </div>

                {/* Update this container to hold BOTH buttons side-by-side */}
                <div className="flex gap-3">
                    <Link href={`/teacher/courses/${courseId}/gradebook`} className="bg-purple-700 text-white px-4 py-2 rounded shadow hover:bg-purple-600 transition font-medium">
                        Open Gradebook
                    </Link>
                    <Link href={`/teacher/attendance?courseId=${courseId}`} className="bg-blue-900 text-white px-4 py-2 rounded shadow hover:bg-blue-800 transition font-medium">
                        Take Attendance
                    </Link>
                </div>
            </div>

            {/* --- NEW: Schedule Management Panel --- */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8 p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Set Class Schedule</h2>

                {scheduleMessage.text && (
                    <div className={`p-3 rounded mb-4 text-sm font-medium ${scheduleMessage.type === 'error' ? 'bg-red-100 text-red-700' : scheduleMessage.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                        {scheduleMessage.text}
                    </div>
                )}

                <form onSubmit={handleUpdateSchedule} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Days</label>
                        <input type="text" placeholder="e.g., Mon/Wed/Fri" value={scheduleData.meetingDays} onChange={e => setScheduleData({ ...scheduleData, meetingDays: e.target.value })} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Time</label>
                        <input type="text" placeholder="e.g., 10:00 AM - 11:30 AM" value={scheduleData.meetingTime} onChange={e => setScheduleData({ ...scheduleData, meetingTime: e.target.value })} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Classroom Location</label>
                        <input type="text" placeholder="e.g., Science Building, Room 304" value={scheduleData.location} onChange={e => setScheduleData({ ...scheduleData, location: e.target.value })} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" required />
                    </div>
                    <div className="md:col-span-3 flex justify-end mt-2">
                        <button type="submit" className="bg-gray-900 text-white font-bold py-2 px-6 rounded hover:bg-gray-800 transition">
                            Publish Schedule
                        </button>
                    </div>
                </form>
            </div>

            {/* Existing Roster Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                {loading ? (
                    <p className="p-8 text-gray-500 text-center animate-pulse">Loading student roster...</p>
                ) : students.length === 0 ? (
                    <p className="p-8 text-gray-500 text-center">No students are currently enrolled in this course.</p>
                ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrollment Date</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {students.map((student) => (
                                <tr key={student.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{student.studentName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(student.enrolledAt).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}