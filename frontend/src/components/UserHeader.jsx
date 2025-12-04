import React, { useState } from 'react';
import { ShieldCheck, Bell, User, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const UserHeader = () => {
    const navigate = useNavigate();
    const [language, setLanguage] = useState('English');

    const handleLogout = async () => {
        try {
            const access = localStorage.getItem('access_token');
            const refresh = localStorage.getItem('refresh_token');
            await fetch('http://localhost:5000/api/auth/logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(access ? { Authorization: `Bearer ${access}` } : {}),
                },
                body: JSON.stringify({ refresh_token: refresh }),
            });
        } catch (e) {
            // ignore network errors; proceed to clear client state
        } finally {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user_id');
            localStorage.removeItem('role');
            // optional: clear latest policy context
            // localStorage.removeItem("latest_summary");
            // localStorage.removeItem("latest_policy_number");
            navigate('/login');
        }
    };

    return (
        <header className="fixed top-0 left-0 w-screen h-16 bg-indigo-600 text-white flex items-center justify-between px-4 sm:px-6 shadow-md z-50">
            <div className="flex items-center p-5 space-x-2">
                <span className="text-2xl font-extrabold text-pink-300">S</span>
                <span className="text-xl font-semibold">SaralBima</span>
            </div>

            <div className="flex items-center gap-4 sm:gap-6">
                <div className="relative hidden md:block w-64">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                        <Search className="h-5 w-5 text-indigo-100" />
                    </span>
                    <input
                        type="text"
                        placeholder="Search..."
                        className="w-full pl-10 pr-4 py-2 rounded-lg bg-indigo-500 placeholder-indigo-100 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white focus:bg-indigo-400 transition"
                        aria-label="Search"
                    />
                </div>

                {/* Language selector (keeps default as English) */}
                <label htmlFor="language-select" className="sr-only">
                    Select language
                </label>
                <select
                    id="language-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-indigo-500 text-white text-sm px-2 py-1 rounded-lg focus:outline-none focus:ring-2 focus:ring-white border border-white/10"
                    aria-label="Language selector"
                >
                    <option>English</option>
                    <option>Hindi</option>
                </select>

                <button
                    type="button"
                    className="relative p-1 rounded-full hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-white"
                    aria-label="Notifications"
                >
                    <Bell className="h-6 w-6" />
                    <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full" />
                </button>

                <button
                    type="button"
                    className="p-1 rounded-full hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-white"
                    aria-label="User menu"
                >
                    <User className="h-6 w-6" />
                </button>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="ml-3 bg-white/10 hover:bg-white/20 text-white text-sm py-1 px-3 rounded-lg border border-white/10"
                >
                    Logout
                </button>
            </div>
        </header>
    );
};

export default UserHeader;
