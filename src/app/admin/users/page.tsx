'use client';

import { useState, useEffect } from 'react';

// Define a TypeScript interface for our user data
interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  faculty?: string; // New optional field
  program?: string; // New optional field
}

// The Academic Structure Mapping
const academicStructure: Record<string, string[]> = {
  "Faculty of Computing & IT": ["BSc Software Engineering", "BSc Computer Science", "BSc Data Science", "BSc Cybersecurity"],
  "Faculty of Business & Law": ["BBA Accounting", "BBA Finance", "BBA Marketing", "LLB Law"],
  "Faculty of Engineering": ["BEng Mechanical", "BEng Civil", "BEng Electrical & Electronics"],
};

export default function ManageUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Added faculty and program to the initial state
  const [formData, setFormData] = useState({ 
    name: '', email: '', password: '', role: 'student', faculty: '', program: '' 
  });
  
  const [message, setMessage] = useState({ text: '', type: '' });

  // Fetch users when the page loads
  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok) setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle Form Submission
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: 'Creating user...', type: 'info' });

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: 'User created successfully!', type: 'success' });
        // Reset form completely including the new fields
        setFormData({ name: '', email: '', password: '', role: 'student', faculty: '', program: '' }); 
        fetchUsers(); // Refresh the table
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Manage Users</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Create User Form */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-fit">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Add New User</h2>
          
          {message.text && (
            <div className={`p-3 rounded mb-4 text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleCreateUser} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name</label>
              <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email Address</label>
              <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Temporary Password</label>
              <input type="password" required value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">System Role</label>
              <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500">
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {/* CONDITIONAL RENDERING: Only show Faculty and Program if role is 'student' */}
            {formData.role === 'student' && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4 mt-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Faculty</label>
                  <select 
                    required 
                    value={formData.faculty} 
                    onChange={(e) => setFormData({ ...formData, faculty: e.target.value, program: '' })} 
                    className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">-- Select Faculty --</option>
                    {Object.keys(academicStructure).map(fac => (
                      <option key={fac} value={fac}>{fac}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Academic Program</label>
                  <select 
                    required 
                    value={formData.program} 
                    onChange={(e) => setFormData({ ...formData, program: e.target.value })} 
                    disabled={!formData.faculty}
                    className="mt-1 w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-200 disabled:cursor-not-allowed"
                  >
                    <option value="">-- Select Program --</option>
                    {formData.faculty && academicStructure[formData.faculty].map(prog => (
                      <option key={prog} value={prog}>{prog}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded hover:bg-blue-700 transition mt-4">
              Create User
            </button>
          </form>
        </div>

        {/* Right Column: Users Data Table */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">System Users</h2>
          
          {loading ? (
            <p className="text-gray-500 animate-pulse">Loading users...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Email / Role</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Academic Details</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                        {user.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="text-gray-900 mb-1">{user.email}</div>
                        <span className={`px-2 inline-flex text-xs leading-5 font-bold rounded-full 
                          ${user.role === 'admin' ? 'bg-purple-100 text-purple-800 border border-purple-200' : 
                            user.role === 'teacher' ? 'bg-blue-100 text-blue-800 border border-blue-200' : 
                            'bg-emerald-100 text-emerald-800 border border-emerald-200'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {user.role === 'student' ? (
                          <div className="flex flex-col">
                            <span className="font-bold text-gray-800">{user.program || 'Undeclared'}</span>
                            <span className="text-xs text-gray-500">{user.faculty || 'Unassigned'}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">N/A (Staff)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}