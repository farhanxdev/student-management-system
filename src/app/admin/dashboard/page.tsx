'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface DashboardStats {
  totalStudents: number;
  totalProfessors: number;
  totalCourses: number;
  totalEnrollments: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/dashboard');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">University Administration</h1>
        <p className="text-gray-600">Welcome to the master control panel. Monitor academic metrics and manage system data.</p>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <p className="text-gray-500 font-medium animate-pulse">Loading university statistics...</p>
        </div>
      ) : (
        <>
          {/* Top Level Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-blue-500">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Students</h3>
              <p className="text-4xl font-bold text-gray-800 mt-2">{stats?.totalStudents || 0}</p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-purple-500">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Active Professors</h3>
              <p className="text-4xl font-bold text-gray-800 mt-2">{stats?.totalProfessors || 0}</p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-green-500">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Courses Offered</h3>
              <p className="text-4xl font-bold text-gray-800 mt-2">{stats?.totalCourses || 0}</p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 border-l-4 border-l-yellow-500">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Enrollments</h3>
              <p className="text-4xl font-bold text-gray-800 mt-2">{stats?.totalEnrollments || 0}</p>
            </div>

          </div>

          {/* Quick Actions Panel */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-800 mb-6">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <Link href="/admin/users" className="flex items-center justify-between p-4 bg-gray-50 rounded hover:bg-blue-50 border border-gray-100 transition group">
                <span className="font-medium text-gray-700 group-hover:text-blue-700">Add New User</span>
                <span className="text-gray-400 group-hover:text-blue-500">→</span>
              </Link>

              <Link href="/admin/courses" className="flex items-center justify-between p-4 bg-gray-50 rounded hover:bg-green-50 border border-gray-100 transition group">
                <span className="font-medium text-gray-700 group-hover:text-green-700">Create Course</span>
                <span className="text-gray-400 group-hover:text-green-500">→</span>
              </Link>

              <Link href="/admin/enrollments" className="flex items-center justify-between p-4 bg-gray-50 rounded hover:bg-yellow-50 border border-gray-100 transition group">
                <span className="font-medium text-gray-700 group-hover:text-yellow-700">Batch Enroll Student</span>
                <span className="text-gray-400 group-hover:text-yellow-500">→</span>
              </Link>

            </div>
          </div>
        </>
      )}
    </div>
  );
}