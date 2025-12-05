import React, { useEffect, useState } from 'react';
import { ShieldCheck, Mail, Lock } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function LoginPage() {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (!email || !password) { setError("Email and password required"); return; }
        setLoading(true);
        try {
            const res = await fetch("http://localhost:5000/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const body = await res.json();
            if (!res.ok) {
                setError(body.message || body.error || "Login failed");
                return;
            }
            if (body.access_token) localStorage.setItem("access_token", body.access_token);
            if (body.refresh_token) localStorage.setItem("refresh_token", body.refresh_token);
            if (body.user_id) localStorage.setItem("user_id", String(body.user_id));
            if (body.role) localStorage.setItem("role", String(body.role));

            const role = (body.role || "").toLowerCase();
            if (role === "admin") {
                navigate("/admin-dashboard");
            } else if (role === "agent") {
                navigate("/agent-policy-summary");
            } else {
                navigate("/upload-policy");
            }
        } catch (err) {
            console.error(err);
            setError("Network or server error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-0 w-full h-full bg-gradient-to-br from-violet-100 to-indigo-200 flex flex-col justify-start items-center px-4 py-12 sm:py-16 font-sans overflow-y-auto">

            <div className="flex items-center p-5 space-x-2 border-b border-purple-600">
                <span className="text-2xl font-extrabold text-pink-300">S</span>
                <span className="text-xl font-semibold">SaralBima</span>
            </div>

            <div className="bg-white p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md">

                <h2 className="text-3xl font-bold text-gray-900 text-center">
                    Welcome Back
                </h2>
                <p className="text-sm text-gray-500 text-center mb-8">
                    Login to your account
                </p>

                <form onSubmit={submit} className="space-y-4">

                    <div>
                        <label className="text-sm font-medium">Mobile Number / Email ID</label>
                        <input
                            type="text"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full mt-1 p-2 border rounded"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium">Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full mt-1 p-2 border rounded"
                        />
                    </div>
                    {error && <div className="text-red-600 text-sm">{error}</div>}
                    <div className="flex justify-between items-center">
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 bg-indigo-600 text-white rounded"
                        >
                            {loading ? "Logging in..." : "Login"}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate("/register")}
                            className="text-sm text-indigo-600"
                        >
                            New User?{' '}
                            <span className="font-medium text-indigo-600 hover:underline">
                                Sign Up
                            </span>
                        </button>
                    </div>
                </form>

                <div className="flex flex-col sm:flex-row justify-between items-center mt-6 text-sm">
                    <a
                        href="#"
                        className="font-medium text-indigo-600 hover:underline mb-2 sm:mb-0"
                    >
                        Forgot Password?
                    </a>
                </div>
            </div>

        </div>
    );
}
