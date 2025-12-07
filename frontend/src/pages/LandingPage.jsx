import React from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Laptop, ArrowRight } from "lucide-react";

export default function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-b from-purple-700 via-purple-600 to-purple-800 text-white flex flex-col">
            <header className="w-full py-6 px-10 flex justify-between items-center">
                <h1 className="text-3xl font-bold tracking-wide">Saral Bima</h1>
                <div className="space-x-4">
                    <button
                        onClick={() => navigate("/login")}
                        className="bg-white text-purple-700 font-semibold px-6 py-2 rounded-xl shadow-lg hover:bg-purple-100">
                        Login
                    </button>
                    <button
                        onClick={() => navigate("/register")}
                        className="bg-purple-900 text-white font-semibold px-6 py-2 rounded-xl shadow-lg hover:bg-purple-950">
                        Sign Up
                    </button>
                </div>
            </header>

            {/* keep centered on small screens, spread between on large screens to avoid right-side blank */}
            <main className="flex-1 flex w-full flex-col lg:flex-row items-center justify-center lg:justify-between px-10 gap-16">
                <div className="max-w-xl space-y-6">
                    <h2 className="text-5xl font-extrabold leading-tight">
                        Insurance Made <span className="text-purple-300">Easy & Clear</span>
                    </h2>
                    <p className="text-lg text-purple-200 leading-relaxed">
                        Saral Bima simplifies the complexities of insurance so you can make informed,
                        stress-free choices. Compare, understand and manage policies all in one place.
                    </p>

                    <button
                        onClick={() => navigate("/register")}
                        className="mt-4 bg-white text-purple-700 font-semibold px-7 py-3 rounded-2xl shadow-xl hover:bg-purple-100 flex items-center gap-2">
                        Get Started <ArrowRight className="w-5 h-5" />
                    </button>
                </div>

                <div className="grid grid-cols-2 gap-6 w-full max-w-xl">
                    <div className="bg-purple-900/40 p-6 rounded-2xl backdrop-blur-lg shadow-xl flex flex-col items-center text-center gap-3">
                        <Shield className="w-10 h-10 text-purple-200" />
                        <p className="font-medium">Secure Insurance Guidance</p>
                    </div>
                    <div className="bg-purple-900/40 p-6 rounded-2xl backdrop-blur-lg shadow-xl flex flex-col items-center text-center gap-3">
                        <Laptop className="w-10 h-10 text-purple-200" />
                        <p className="font-medium">Smooth Website Experience</p>
                    </div>
                    <div className="col-span-2 bg-purple-900/40 p-6 rounded-2xl backdrop-blur-lg shadow-xl text-center">
                        <h3 className="text-xl font-semibold mb-2">Everything You Need</h3>
                        <p className="text-purple-200 text-sm leading-relaxed">
                            From comparing plans to understanding claims: Saral Bima keeps things simple so you stay confident.
                        </p>
                    </div>
                </div>
            </main>

            <footer className="text-center py-6 text-purple-200 text-sm">
                IITM BS in Data Science and Applications, Software Engineering Course Project, Group 4
            </footer>
        </div>
    );
}
