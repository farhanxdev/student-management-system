'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth } from '@/src/lib/firebase';
import { signOut } from 'firebase/auth';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();

    const handleLogout = async () => {
        // 1. Sign out of Firebase
        await signOut(auth);

        // 2. Call our API to delete the secure HTTP-only cookie
        await fetch('/api/auth/logout', { method: 'POST' });

        // 3. Redirect to login
        router.push('/login');
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* Sidebar */}
            <aside className="w-64 bg-gray-900 text-white flex flex-col">
                <div className="p-6">
                    <h2 className="text-2xl font-bold">SMS Admin</h2>
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    <Link href="/admin/dashboard" className="block px-4 py-2 rounded bg-gray-800 hover:bg-gray-700">
                        Dashboard
                    </Link>
                    <Link href="/admin/users" className="block px-4 py-2 rounded hover:bg-gray-700">
                        Manage Users
                    </Link>
                    <Link href="/admin/courses" className="block px-4 py-2 rounded hover:bg-gray-700">
                        Manage Courses
                    </Link>
                    <Link href="/admin/enrollments" className="block px-4 py-2 rounded hover:bg-gray-700">
                        Course Enrollments
                    </Link>
                    <div className="pt-4 mt-4 border-t border-gray-700">
                        <p className="px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">System</p>
                        <Link href="/admin/settings" className="block px-4 py-2 rounded hover:bg-gray-800 transition">
                            Global Settings
                        </Link>
                    </div>
                    <div className="pt-4 mt-4 border-t border-gray-700">
                        <Link href="/admin/profile" className="block px-4 py-2 rounded hover:bg-gray-800 transition">
                            👤 My Profile
                        </Link>
                    </div>
                </nav>

                <div className="p-4 border-t border-gray-800">
                    <button
                        onClick={handleLogout}
                        className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded transition-colors"
                    >
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto text-black">
                {children}
            </main>
        </div>
    );
}