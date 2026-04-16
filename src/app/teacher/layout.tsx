'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth } from '@/src/lib/firebase';
import { signOut } from 'firebase/auth';

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();

    const handleLogout = async () => {
        // Sign out of Firebase
        await signOut(auth);

        // Call our API to delete the secure HTTP-only cookie
        await fetch('/api/auth/logout', { method: 'POST' });

        // Redirect to login
        router.push('/login');
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* Teacher Sidebar - Using a different color (Blue) to distinguish from Admin */}
            <aside className="w-64 bg-blue-900 text-white flex flex-col">
                <div className="p-6">
                    <h2 className="text-2xl font-bold">Teacher Portal</h2>
                </div>


                <nav className="flex-1 px-4 space-y-2">
                    <Link href="/teacher/dashboard" className="block px-4 py-2 rounded bg-blue-800 hover:bg-blue-700 transition">
                        Dashboard
                    </Link>
                    <Link href="/teacher/courses" className="block px-4 py-2 rounded hover:bg-blue-700 transition">
                        My Courses
                    </Link>
                    <Link href="/teacher/attendance" className="block px-4 py-2 rounded hover:bg-blue-700 transition">
                        Attendance
                    </Link>
                    {/* Add this new Grades link! */}
                    <Link href="/teacher/grades" className="block px-4 py-2 rounded hover:bg-blue-700 transition">
                        Submit Grades
                    </Link>
                   
                    <div className="pt-4 mt-4 border-t border-purple-900/30">
                        <Link href="/teacher/profile" className="block px-4 py-2 rounded hover:bg-purple-800 transition">
                            ⚙️ Profile Settings
                        </Link>
                    </div>
                </nav>

                <div className="p-4 border-t border-blue-800">
                    <button
                        onClick={handleLogout}
                        className="w-full bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded transition-colors"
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