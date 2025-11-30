import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

// ...existing code...
  const handleSubmit = async (e) => {
    e.preventDefault();
    // simple client-side validation
    if (!name.trim() || !email.trim() || !password) {
      alert('Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    try {
      // Use Vite env var if available, fall back to localhost.
      // Avoid referencing `process` at runtime in the browser (causes "process is not defined").
      const API_BASE = import.meta?.env?.VITE_API_BASE || 'http://localhost:5000';
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });

      // Read body once and parse safely
      const text = await res.text();
      let body;
      try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text }; }

      console.log('Signup response', res.status, body);

      if (!res.ok) {
        const msg = body?.message || body?.raw || res.statusText || `Signup failed (${res.status})`;
        throw new Error(msg);
      }

      console.log('Signup success', body);
      // navigate to the app's login route
      navigate('/login');
    } catch (err) {
      alert('Signup error: ' + (err.message || err));
    }
  };
// ...existing code...

  return (
    <div className="fixed inset-0 z-0 w-full h-full bg-gradient-to-br from-violet-100 to-indigo-200 flex flex-col justify-start items-center px-4 py-12 sm:py-16 font-sans overflow-y-auto">

      <div className="flex items-center p-5 space-x-2 border-b border-purple-600">
        <span className="text-2xl font-extrabold text-pink-300">S</span>
        <span className="text-xl font-semibold">SaralBima</span>
      </div>

      <div className="bg-white p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md">


        <h2 className="text-3xl font-bold text-gray-900 text-center">
          Create Account
        </h2>
        <p className="text-sm text-gray-500 text-center mb-8">
          Sign up to get started with your Saral Bima account
        </p>

        <form onSubmit={handleSubmit}>
          {/* name */}
          <div className="mb-5">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                <User className="h-5 w-5 text-gray-400" />
              </span>
              <input type="text" id="name" value={name} onChange={(e)=>setName(e.target.value)} placeholder="Your Full Name" className="w-full pl-11 pr-3 py-3 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200" />
            </div>
          </div>

          {/* email */}
          <div className="mb-5">
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400" />
              </span>
              <input type="email" id="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="mail@domain.com" className="w-full pl-11 pr-3 py-3 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200" />
            </div>
          </div>

          {/* password */}
          <div className="mb-5">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </span>
              <input type="password" id="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="••••••••" className="w-full pl-11 pr-3 py-3 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200" />
            </div>
          </div>

          {/* confirm password */}
          <div className="mb-6">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </span>
              <input type="password" id="confirmPassword" value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} placeholder="••••••••" className="w-full pl-11 pr-3 py-3 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200" />
            </div>
          </div>

          <button type="submit" className="w-full bg-indigo-600 text-white py-3.5 rounded-lg font-semibold text-sm uppercase tracking-wide hover:bg-indigo-700 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">Sign Up</button>
        </form>

        <div className="flex justify-center items-center mt-6 text-sm">
          {/* simplified to a single working link */}
          <a
            href="#"
            className="text-gray-700 hover:text-black"
            onClick={(e) => {
              e.preventDefault();
              navigate('/login');
            }}
          >
            Already have an account?{' '}
            <span className="font-medium text-indigo-600 hover:underline">
              Login
            </span>
         </a>
       </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 lg:gap-8 mt-10 w-full max-w-4xl">

        <div className="bg-white/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg flex-1">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">
            Why Join Saral Bima?
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Understand your policies easily and get real-time
            updates on your insurance benefits. All in one place.
          </p>
        </div>
      </div>
    </div>
  );
}
