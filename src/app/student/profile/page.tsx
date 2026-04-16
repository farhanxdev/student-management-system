'use client';

import { useState, useEffect } from 'react';

export default function MyProfilePage() {
  // --- EXISTING PROFILE STATE ---
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', role: '' });
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // --- PASSWORD STATE ---
  const [passwordData, setPasswordData] = useState({ newPassword: '', confirmPassword: '' });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({ text: '', type: '' });

  // 1. Fetch current user data (Using the faster, dedicated Profile API!)
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/user/profile'); 
        if (res.ok) {
          const data = await res.json();
          setFormData({
            name: data.profile.name || '',
            email: data.profile.email || 'student@university.edu',
            phone: data.profile.phone || '',
            role: data.profile.program || 'Student'
          });
          setProfilePic(data.profile.profilePicture || null);
        }
      } catch (error) {
        console.error('Failed to load profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // 2. Handle Image Selection & Preview
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ text: 'Image must be smaller than 5MB.', type: 'error' });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => { setSelectedFile(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  // 3. Save Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage({ text: 'Saving profile...', type: 'info' });

    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formData.name, phone: formData.phone, base64Image: selectedFile }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ text: 'Profile updated successfully!', type: 'success' });
        if (data.photoUrl) setProfilePic(data.photoUrl);
        setSelectedFile(null);
      } else { throw new Error(data.error); }
    } catch (error: any) { setMessage({ text: error.message, type: 'error' }); } 
    finally { setIsSaving(false); }
  };

  // 4. Handle Password Change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage({ text: '', type: '' });

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMessage({ text: 'Passwords do not match.', type: 'error' });
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordMessage({ text: 'Password must be at least 6 characters.', type: 'error' });
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordMessage({ text: 'Updating password...', type: 'info' });

    try {
      const res = await fetch('/api/user/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: passwordData.newPassword }),
      });

      const data = await res.json();
      if (res.ok) {
        setPasswordMessage({ text: 'Password updated successfully! You can now use it to log in.', type: 'success' });
        setPasswordData({ newPassword: '', confirmPassword: '' });
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setPasswordMessage({ text: error.message, type: 'error' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">My Profile</h1>
        <p className="text-gray-600">Manage your personal information and account settings.</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500 animate-pulse">Loading profile data...</div>
      ) : (
        <>
          {/* --- FORM 1: PERSONAL INFORMATION --- */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="h-32 bg-emerald-900 w-full relative"></div>

            <form onSubmit={handleSaveProfile} className="p-8 pt-0 relative">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 -mt-16 mb-8 relative z-10">
                <div className="relative group">
                  <div className="h-32 w-32 rounded-full border-4 border-white bg-gray-200 overflow-hidden shadow-lg flex items-center justify-center">
                    {selectedFile ? (
                       <img src={selectedFile} alt="Preview" className="h-full w-full object-cover" />
                    ) : profilePic ? (
                      <img src={profilePic} alt="Profile" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-5xl">👤</span>
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full text-white cursor-pointer hover:bg-blue-700 shadow-md transition transform hover:scale-105">
                    📷
                    <input type="file" accept="image/jpeg, image/png, image/webp" className="hidden" onChange={handleImageChange} />
                  </label>
                </div>
                
                <div className="text-center sm:text-left mb-2">
                  <h2 className="text-2xl font-bold text-gray-800">{formData.name}</h2>
                  <p className="text-gray-500 font-medium">{formData.role}</p>
                </div>
              </div>

              {message.text && (
                <div className={`p-4 rounded-lg mb-6 text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                  {message.text}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
                  <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 border border-gray-300 rounded focus:ring-emerald-500 font-medium text-gray-900" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">University Email</label>
                  <input type="email" disabled value={formData.email} className="w-full p-3 border border-gray-200 rounded bg-gray-50 font-medium text-gray-500 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number</label>
                  <input type="tel" placeholder="(555) 123-4567" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-3 border border-gray-300 rounded focus:ring-emerald-500 font-medium text-gray-900" />
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end">
                <button type="submit" disabled={isSaving} className="bg-emerald-600 text-white font-bold py-3 px-8 rounded hover:bg-emerald-700 transition shadow-md disabled:opacity-50">
                  {isSaving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>

          {/* --- FORM 2: SECURITY & PASSWORD --- */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-8 border-b border-gray-100 bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800 flex items-center">
                <span className="mr-2">🔒</span> Account Security
              </h2>
              <p className="text-sm text-gray-500 mt-1">Update your password to keep your account secure.</p>
            </div>

            <form onSubmit={handlePasswordChange} className="p-8">
              {passwordMessage.text && (
                <div className={`p-4 rounded-lg mb-6 text-sm font-medium ${passwordMessage.type === 'error' ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-green-100 text-green-800 border border-green-200'}`}>
                  {passwordMessage.text}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">New Password</label>
                  <input 
                    type="password" 
                    required 
                    minLength={6}
                    value={passwordData.newPassword} 
                    onChange={e => setPasswordData({...passwordData, newPassword: e.target.value})} 
                    className="w-full p-3 border border-gray-300 rounded focus:ring-emerald-500 font-medium text-gray-900"
                    placeholder="Enter new password"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Confirm New Password</label>
                  <input 
                    type="password" 
                    required 
                    minLength={6}
                    value={passwordData.confirmPassword} 
                    onChange={e => setPasswordData({...passwordData, confirmPassword: e.target.value})} 
                    className="w-full p-3 border border-gray-300 rounded focus:ring-emerald-500 font-medium text-gray-900"
                    placeholder="Confirm new password"
                  />
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button 
                  type="submit" 
                  disabled={isUpdatingPassword || !passwordData.newPassword}
                  className="bg-gray-800 text-white font-bold py-3 px-8 rounded hover:bg-gray-900 transition shadow-md disabled:opacity-50"
                >
                  {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}