import React, { useEffect, useState } from 'react';
import { ShieldCheck, Mail, Lock } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function LoginPage() {

    const [faqs, setFaqs] = useState([]);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        fetch("http://localhost:5000/api/faqs/")
            .then((res) => res.json())
            .then((data) => {
                console.log("Fetched FAQs:", data);
                setFaqs(data);
            })
            .catch((err) => console.error("FAQ Fetch Error:", err));
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const res = await fetch("http://localhost:5000/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.message || "Login failed");
                setLoading(false);
                return;
            }
            // store tokens (adjust storage/location as needed)
            if (data.access_token) localStorage.setItem("access_token", data.access_token);
            if (data.refresh_token) localStorage.setItem("refresh_token", data.refresh_token);
            // optional: store user_id/role
            if (data.user_id) localStorage.setItem("user_id", data.user_id);
            if (data.role) localStorage.setItem("role", data.role);

            // redirect to upload page
            navigate("/upload-policy");
        } catch (err) {
            console.error("Login error:", err);
            setError("Network error");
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

                <form onSubmit={handleSubmit}>

                    <div className="mb-5">
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-gray-700 mb-2"
                        >
                            Mobile Number / Email ID
                        </label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                                <Mail className="h-5 w-5 text-gray-400" />
                            </span>
                            <input
                                type="text"
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full pl-11 pr-3 py-3 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
                            />
                        </div>
                    </div>

                    <div className="mb-6">
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-gray-700 mb-2"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-400" />
                            </span>
                            <input
                                type="password"
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full pl-11 pr-3 py-3 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
                            />
                        </div>
                    </div>

                    {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full ${loading ? "bg-indigo-400" : "bg-indigo-600 hover:bg-indigo-700"} text-white py-3.5 rounded-lg font-semibold text-sm uppercase tracking-wide transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2`}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                <div className="flex flex-col sm:flex-row justify-between items-center mt-6 text-sm">
                    <a
                        href="#"
                        className="font-medium text-indigo-600 hover:underline mb-2 sm:mb-0"
                    >
                        Forgot Password?
                    </a>
                    <Link to="/register" className="text-gray-700 hover:text-black">
                        New User?{' '}
                        <span className="font-medium text-indigo-600 hover:underline">
                            Sign Up
                        </span>
                    </Link>
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 lg:gap-8 mt-10 w-full max-w-4xl">

                {/* FAQ SECTION DYNAMIC */}
                <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg flex-1">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        FAQ Section
                    </h3>

                    {faqs.length === 0 ? (
                        <p className="text-sm text-gray-500">No FAQs...</p>
                    ) : (
                        <ul className="space-y-3">
                            {faqs.map((faq) => (
                                <li key={faq.id} className="border-b pb-2">
                                    <p className="font-medium text-gray-800">{faq.question}</p>
                                    <p className="text-sm text-gray-600">{faq.answer}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* NEWS */}
                <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg flex-1">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        General Insurance News
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                        Stay updated with the latest news in the insurance industry. Learn
                        about new regulations, tips for staying safe, and how to make the
                        most of your policies.
                    </p>
                </div>
            </div>

        </div>
    );
}
