'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
// Import Recharts components
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

// Colors for our charts
const COLORS = ['#059669', '#2563EB', '#7C3AED', '#DB2777', '#EA580C'];

export default function AdminDashboardPage() {
    const [stats, setStats] = useState({ users: 0, courses: 0, enrollments: 0 });
    const [analytics, setAnalytics] = useState({ facultyData: [], revenueData: [] });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Fetch raw counts and the new chart analytics in parallel!
                const [usersRes, coursesRes, analyticsRes] = await Promise.all([
                    fetch('/api/admin/users'),
                    fetch('/api/admin/courses'),
                    fetch('/api/admin/analytics') // Our new route
                ]);

                if (usersRes.ok && coursesRes.ok && analyticsRes.ok) {
                    const users = await usersRes.json();
                    const courses = await coursesRes.json();
                    const analyticsData = await analyticsRes.json();

                    setStats({
                        users: users.length,
                        courses: courses.length,
                        enrollments: 0 // You can add an enrollments fetch here later if needed
                    });

                    setAnalytics(analyticsData);
                }
            } catch (error) {
                console.error('Failed to fetch dashboard data', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    // Helper to format currency in tooltips
    const formatMoney = (value: number) => `$${value.toLocaleString()}`;

    return (
        <div className="p-8 max-w-7xl mx-auto">
            <div className="mb-8 flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">Administrator Overview</h1>
                    <p className="text-gray-600">Real-time system analytics and university management.</p>
                </div>
                <Link href="/admin/settings" className="bg-gray-800 text-white px-4 py-2 rounded shadow hover:bg-gray-700 transition font-medium text-sm">
                    ⚙️ System Settings
                </Link>
            </div>

            {loading ? (
                <div className="py-12 text-center">
                    <p className="text-gray-500 animate-pulse font-medium text-lg">Aggregating university data...</p>
                </div>
            ) : (
                <>
                    {/* Top KPI Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-blue-500">
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">Total System Users</p>
                            <p className="text-4xl font-extrabold text-gray-800">{stats.users}</p>
                        </div>
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-purple-500">
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">Active Courses</p>
                            <p className="text-4xl font-extrabold text-gray-800">{stats.courses}</p>
                        </div>
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-emerald-500">
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">Total Revenue Collected</p>
                            <p className="text-4xl font-extrabold text-emerald-600">
                                {formatMoney(analytics.revenueData.reduce((sum: number, item: any) => sum + item.value, 0))}
                            </p>
                        </div>
                    </div>

                    {/* Data Visualization Section */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

                        {/* Bar Chart: Students per Faculty */}
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                            <h2 className="text-lg font-bold text-gray-800 mb-6">Student Distribution by Faculty</h2>
                            <div className="h-80 w-full">
                                {analytics.facultyData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={analytics.facultyData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                            <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                                            <Tooltip
                                                cursor={{ fill: '#F3F4F6' }}
                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                            />
                                            <Bar dataKey="students" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={40}>
                                                {analytics.facultyData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-gray-400">No student data available.</div>
                                )}
                            </div>
                        </div>

                        {/* Donut Chart: Revenue by Semester */}
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                            <h2 className="text-lg font-bold text-gray-800 mb-6">Financial Revenue by Term</h2>
                            <div className="h-80 w-full">
                                {analytics.revenueData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={analytics.revenueData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={80}
                                                outerRadius={110}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {analytics.revenueData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                formatter={(value: any) => formatMoney(Number(value))}
                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                            />
                                            <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-gray-400">No financial transactions recorded yet.</div>
                                )}
                            </div>
                        </div>

                    </div>
                </>
            )}
        </div>
    );
}