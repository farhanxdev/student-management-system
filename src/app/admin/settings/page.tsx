'use client';

import { useState, useEffect } from 'react';

export default function SystemSettingsPage() {
  const [currentSemester, setCurrentSemester] = useState('Loading...');
  const [newSemester, setNewSemester] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Fetch the current global state on load
  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings');
      if (res.ok) {
        const data = await res.json();
        setCurrentSemester(data.currentSemester || 'Fall 2026');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Execute the rollover
  const handleRollover = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Add a strict confirmation prompt to prevent accidental clicks!
    const isConfirmed = window.confirm(
      `WARNING: You are about to archive ${currentSemester} and open the system for ${newSemester}. Students will lose access to their current dashboards and must register for new courses. Proceed?`
    );

    if (!isConfirmed) return;

    setIsProcessing(true);
    setMessage({ text: 'Executing system-wide rollover...', type: 'info' });

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newSemester }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: data.message, type: 'success' });
        setNewSemester('');
        fetchSettings(); // Refresh the active semester display
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">System Settings</h1>
        <p className="text-gray-600">Global configurations and master controls for the University Management System.</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-8">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-800">Academic Term Management</h2>
        </div>
        
        <div className="p-6">
          <div className="flex items-center justify-between bg-blue-50 border border-blue-100 p-4 rounded-lg mb-8">
            <div>
              <p className="text-sm text-blue-800 font-medium uppercase tracking-wider mb-1">Currently Active Semester</p>
              <p className="text-3xl font-extrabold text-blue-900">{currentSemester}</p>
            </div>
            <div className="h-12 w-12 bg-blue-200 text-blue-700 rounded-full flex items-center justify-center text-2xl shadow-inner">
              🎓
            </div>
          </div>

          {/* DANGER ZONE */}
          <div className="border border-red-200 rounded-lg p-6 bg-red-50">
            <h3 className="text-red-800 font-bold text-lg mb-2 flex items-center">
              <span className="mr-2">⚠️</span> Execute Semester Rollover
            </h3>
            <p className="text-red-700 text-sm mb-6">
              Executing a rollover will securely archive all current enrollments, attendance records, and grades. The Student Dashboard and Registration portals will immediately clear out to accept registrations for the new semester. <strong>This action cannot be easily undone.</strong>
            </p>

            {message.text && (
              <div className={`p-3 rounded mb-4 text-sm font-medium ${message.type === 'error' ? 'bg-red-200 text-red-900' : message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                {message.text}
              </div>
            )}

            <form onSubmit={handleRollover} className="flex flex-col sm:flex-row gap-4">
              <input 
                type="text" 
                required
                placeholder="e.g., Spring 2027" 
                value={newSemester}
                onChange={(e) => setNewSemester(e.target.value)}
                className="flex-1 p-3 border border-red-300 rounded focus:ring-red-500 focus:border-red-500 font-medium text-gray-900"
              />
              <button 
                type="submit" 
                disabled={isProcessing}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded transition shadow-md disabled:opacity-50"
              >
                {isProcessing ? 'Processing...' : 'Run Rollover'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}