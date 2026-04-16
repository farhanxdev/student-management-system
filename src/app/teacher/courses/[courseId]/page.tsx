'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Announcement {
  id: string;
  title: string;
  message: string;
  datePosted: string;
  professorName: string;
}

export default function AnnouncementsTab() {
  const params = useParams();
  const courseId = params.courseId as string;

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newPost, setNewPost] = useState({ title: '', message: '' });
  const [isPosting, setIsPosting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(true);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/teacher/announcements?courseId=${courseId}`);
      if (res.ok) setAnnouncements(await res.json());
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) fetchAnnouncements();
  }, [courseId]);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPosting(true);
    setMessage({ text: 'Broadcasting to students...', type: 'info' });

    try {
      const res = await fetch('/api/teacher/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          courseId, 
          courseName: `Course ${courseId}`, // 🛠️ FIX: Added this line back in so Firestore doesn't get "undefined"!
          ...newPost 
        }),
      });

      if (res.ok) {
        setMessage({ text: 'Announcement broadcasted successfully!', type: 'success' });
        setNewPost({ title: '', message: '' });
        fetchAnnouncements(); 
      } else {
        throw new Error('Failed to post announcement');
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setIsPosting(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-gray-500 animate-pulse font-medium">Loading classroom feed...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Post Editor */}
      <div className="lg:col-span-1">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Post New Message</h2>
          
          {message.text && (
            <div className={`p-3 rounded mb-4 text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-700' : message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handlePostAnnouncement} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Subject</label>
              <input type="text" required placeholder="e.g., Room Change Today!" value={newPost.title} onChange={e => setNewPost({...newPost, title: e.target.value})} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Message</label>
              <textarea required rows={5} placeholder="Type your announcement here..." value={newPost.message} onChange={e => setNewPost({...newPost, message: e.target.value})} className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 resize-none text-sm" />
            </div>
            <button type="submit" disabled={isPosting} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded transition disabled:opacity-50">
              {isPosting ? 'Broadcasting...' : 'Publish to Students'}
            </button>
          </form>
        </div>
      </div>

      {/* Feed Feed */}
      <div className="lg:col-span-2 space-y-4">
        {announcements.length === 0 ? (
          <div className="bg-gray-50 border border-dashed border-gray-300 p-8 text-center rounded-lg">
            <p className="text-gray-500 font-medium">No announcements have been posted yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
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
  );
}