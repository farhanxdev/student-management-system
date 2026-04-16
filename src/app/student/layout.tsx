'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth } from '@/src/lib/firebase';
import { signOut } from 'firebase/auth';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();

    const handleLogout = async () => {
        await signOut(auth);
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            <aside className="w-64 bg-emerald-900 text-white flex flex-col">
                <div className="p-6">
                    <h2 className="text-2xl font-bold">Student Portal</h2>
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    <Link href="/student/dashboard" className="block px-4 py-2 rounded bg-emerald-800 hover:bg-emerald-700 transition">
                        My Dashboard
                    </Link>
                    <Link href="/student/schedule" className="block px-4 py-2 rounded hover:bg-emerald-700 transition">
                        Class Schedule
                    </Link>
                    <Link href="/student/registration" className="block px-4 py-2 rounded hover:bg-emerald-700 transition">
                        Course Registration
                    </Link>
                    {/* Add the Financial Account Link! */}
                    <Link href="/student/billing" className="block px-4 py-2 rounded hover:bg-emerald-700 transition">
                        Tuition & Billing
                    </Link>
                    <div className="pt-4 mt-4 border-t border-emerald-900/30">
                    <Link href="/student/profile" className="block px-4 py-2 rounded hover:bg-emerald-700 transition flex items-center">
                        <span className="mr-3">⚙️</span> Profile Settings
                    </Link>
                </div>
                </nav>
                

                <div className="p-4 border-t border-emerald-800">
                    <button
                        onClick={handleLogout}
                        className="w-full bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded transition"
                    >
                        Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 overflow-y-auto text-black">
                {children}
            </main>
        </div>
    );
}