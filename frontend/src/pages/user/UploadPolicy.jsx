import React, { useRef, useState } from "react";
import { UploadCloud, Clock } from 'lucide-react';
import { useNavigate } from "react-router-dom";
import { UserLayout } from '../../layout/UserLayout';

export const UploadPolicy = () => {
    const [policyType, setPolicyType] = useState(""); // "health" or "motor"
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    const navigate = useNavigate();

    const fileInputRef = useRef(null);

    // Tag UI and mapping
    const tags = [
        { label: "Health Insurance", value: "health" },
        { label: "Motor Insurance", value: "motor" }
    ];

    const handleTypeSelect = (type) => {
        setPolicyType(type);
        setError("");
        setResult(null);
    };

    const handleFileChange = (e) => {
        const f = e.target.files[0];
        if (f && f.type !== "application/pdf") {
            setError("Only PDF files are allowed.");
            setFile(null);
            return;
        }
        if (f && f.size > 10 * 1024 * 1024) {
            setError("File size must be less than 10 MB.");
            setFile(null);
            return;
        }
        setFile(f);
        setError("");
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        setError("");
        setResult(null);

        if (!policyType) {
            setError("Please select a policy type.");
            return;
        }
        if (!file) {
            setError("Please select a PDF file to upload.");
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append("policy_type", policyType);
            formData.append("file", file);
            // Optionally add user_id if needed:
            // formData.append("user_id", localStorage.getItem("user_id"));

            const userId = localStorage.getItem("user_id");
            if (userId) formData.append("user_id", userId);

            const accessToken = localStorage.getItem("access_token");
            const res = await fetch("http://localhost:5000/api/llm/chatbot", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
                body: formData,
            });
            const data = await res.json();
            if (!res.ok) {
                setError(
                    (data.error ? `Error: ${data.error}` : "") +
                    (data.details ? ` (${data.details})` : "") ||
                    data.message ||
                    "Upload failed"
                );
                // On API error: keep user on same page (no redirect)
            } else {
                setResult(data);
                // Persist summary and routing context for destination pages
                try {
                    const summary = data.summary;
                    const policyNum = data.policy_number || null;
                    if (summary) {
                        localStorage.setItem("latest_summary", JSON.stringify(summary));
                        localStorage.setItem("latest_product", policyType);
                        if (policyNum) localStorage.setItem("latest_policy_number", policyNum);
                    }
 
                    // decide route — more robust normalization for insurer name
                    let insurerName = "";
                    if (summary) {
                        if (typeof summary === "string") insurerName = summary.toLowerCase();
                        else if (typeof summary === "object" && summary !== null) {
                            insurerName =
                                (summary.insurer ||
                                    summary.insurer_name ||
                                    summary.policy_insurer ||
                                    "") + "";
                        }
                    }
                    const normalized = (insurerName || "").toLowerCase();
                    // remove non-alphanumeric to match "Saral Bima", "saral-bima", "saralbima" etc.
                    const normalizedAlnum = normalized.replace(/[^a-z0-9]/g, "");
                    const containsSaral = normalizedAlnum.includes("saralbima") || (normalized.includes("saral") && normalized.includes("bima"));
 
                    if (policyType === "health") {
                        if (containsSaral) navigate("/health-policy-dashboard");
                        else navigate("/policy-detail-health");
                    } else if (policyType === "motor") {
                        // corrected: navigate to motor dashboard for saral motor policies
                        if (containsSaral) navigate("/motor-policy-dashboard");
                        else navigate("/policy-detail-motor");
                    }
                } catch (navErr) {
                    console.error("Navigation decision error:", navErr);
                }
            }
        } catch (err) {
            setError("Network error");
        } finally {
            setUploading(false);
        }
    };

    // Custom file input trigger
    const triggerFileInput = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = null; // reset so same file can be picked again
            fileInputRef.current.click();
        }
    };

    return (
        <UserLayout>
            <div className="w-full h-full px-4 sm:px-6 lg:px-8 flex justify-center items-start">
                <div className="w-full max-w-2xl flex flex-col items-center py-12 mt-10">

                    <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-10 text-center border border-gray-100 w-full">
                        <UploadCloud className="h-16 w-16 text-indigo-500 mx-auto mb-4" />
                        <h2 className="text-3xl font-bold text-gray-800 mb-2">
                            Upload Your Insurance Policy
                        </h2>
                        <p className="text-gray-500 mb-6">
                            Get AI-powered summaries in under 3 minutes
                        </p>

                        {/* Tag selection UI */}
                        <div className="flex justify-center gap-2 sm:gap-3 flex-wrap mb-8">
                            {tags.map((tag) => (
                                <span
                                    key={tag.value}
                                    onClick={() => handleTypeSelect(tag.value)}
                                    className={`rounded-full px-4 py-1.5 text-sm font-medium cursor-pointer transition-colors
                                        ${policyType === tag.value
                                            ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                        }`}
                                >
                                    {tag.label}
                                </span>
                            ))}
                        </div>

                        <form onSubmit={handleUpload}>
                            <div className="mb-4">
                                <label className="block mb-2 font-medium">Upload PDF (max 10 MB):</label>
                                {/* Hidden file input */}
                                <input
                                    type="file"
                                    accept="application/pdf"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    style={{ display: "none" }}
                                />
                                {/* Custom upload button */}
                                <button
                                    type="button"
                                    onClick={triggerFileInput}
                                    className="py-2 px-4 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold mb-2"
                                    style={{ width: "fit-content", minWidth: "120px" }}
                                    disabled={uploading}
                                >
                                    Click to Upload
                                </button>
                                {/* Show selected file name */}
                                {file && (
                                    <div className="text-xs text-gray-600 mt-1 truncate">
                                        Selected: {file.name}
                                    </div>
                                )}
                            </div>
                            {error && <div className="text-red-600 mb-2">{error}</div>}
                            <button
                                type="submit"
                                disabled={uploading}
                                className="py-1 px-4 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
                                style={{ width: "fit-content", minWidth: "80px" }}
                            >
                                {uploading ? "Uploading..." : "Submit"}
                            </button>
                        </form>
                        {result && (
                            <div className="mt-6 p-4 bg-green-50 rounded">
                                <div className="font-semibold text-green-700 mb-2">{result.reply}</div>
                                {result.summary && (
                                    <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">{JSON.stringify(result.summary, null, 2)}</pre>
                                )}
                                {result.policy_number && (
                                    <div className="mt-2 text-sm text-gray-700">Policy Number: <span className="font-mono">{result.policy_number}</span></div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-center gap-2 text-gray-600 mt-6">
                        <Clock className="h-5 w-5" />
                        <span>Analysis typically completes in 2–3 minutes</span>
                    </div>
                </div>
            </div>
        </UserLayout>
    );
};

export default UploadPolicy;
