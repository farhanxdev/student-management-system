'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Course {
    id: string;
    courseCode: string;
    courseName: string;
    credits: number;
}

export default function ProfessorDashboard() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMyCourses = async () => {
            try {
                const res = await fetch('/api/teacher/courses');
                if (res.ok) {
                    const data = await res.json();
                    setCourses(data);
                }
            } catch (error) {
                console.error('Failed to fetch my courses:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchMyCourses();
    }, []);

    return (
        <div className="p-8 max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Professor Portal</h1>
            <p className="text-gray-600 mb-8">Welcome back. Here is an overview of your assigned academic courses.</p>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-gray-800">My Assigned Courses</h2>
                    <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                        {courses.length} Active Courses
                    </span>
                </div>

                {loading ? (
                    <p className="text-gray-500 animate-pulse">Loading your schedule...</p>
                ) : courses.length === 0 ? (
                    <div className="text-center py-8 bg-gray-50 rounded border border-dashed border-gray-300">
                        <p className="text-gray-500">You have no courses assigned to you yet.</p>
                        <p className="text-sm text-gray-400 mt-1">Please contact the Administrator if this is a mistake.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {courses.map(course => (
                            <div key={course.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition bg-gray-50">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-lg font-bold text-blue-900">{course.courseCode}</h3>
                                    <span className="text-xs font-medium text-gray-500 bg-gray-200 px-2 py-1 rounded">
                                        {course.credits} Credits
                                    </span>
                                </div>
                                <p className="text-gray-700 font-medium mb-4">{course.courseName}</p>


                                <div className="border-t border-gray-200 pt-4 flex gap-2">
                                    <Link
                                        href={`/teacher/courses/${course.id}`}
                                        className="flex-1 bg-white border border-gray-300 text-gray-700 py-1.5 rounded text-sm font-medium hover:bg-gray-100 transition text-center"
                                    >
                                        View Students
                                    </Link>
                                    <Link
                                        href={`/teacher/attendance?courseId=${course.id}`}
                                        className="flex-1 bg-blue-600 text-white py-1.5 rounded text-sm font-medium hover:bg-blue-700 transition text-center"
                                    >
                                        Attendance
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}