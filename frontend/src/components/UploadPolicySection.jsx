// import React from 'react';

// const UploadPolicySection = () => {
//     const handleFileUpload = (e) => {
//         e.preventDefault();
//         console.log("File change event triggered");
//     };

//     return (
//         <div className="flex flex-col h-full">
//             <h2 className="text-xl font-semibold text-gray-700 mb-6">
//                 Upload Policy Document
//             </h2>

//             <div 
//                 className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-purple-300 rounded-xl bg-purple-50 text-center cursor-pointer hover:border-purple-600 hover:bg-purple-100 transition-all duration-200"
//                 onClick={() => document.getElementById('file-upload').click()}
//                 onDragOver={(e) => {
//                     e.preventDefault();
//                     e.currentTarget.classList.add('border-purple-600', 'bg-purple-100');
//                 }}
//                 onDragLeave={(e) => {
//                     e.currentTarget.classList.remove('border-purple-600', 'bg-purple-100');
//                 }}
//                 onDrop={handleFileUpload}
//             >
//                  <svg className="w-10 h-10 text-purple-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.884-7.83l-.004-.004A6 6 0 0115.75 8a6 6 0 014.5 9.778M16 16l-4-4m0 0l-4 4m4-4v9"></path>
//                 </svg>
                
//                 <p className="font-semibold text-purple-800">Drag & Drop or <span className="underline">Click to Browse</span></p>
//                 <p className="mt-1 text-xs text-purple-500">Supported formats: PDF, DOCX, etc.</p>
//                 <input type="file" id="file-upload" className="hidden" onChange={handleFileUpload} />
//             </div>

//             <div className="mt-4">
//                 <p className="text-sm font-medium text-gray-700">Uploaded Files:</p>
//                 <ul className="list-none p-0 mt-2 space-y-1 text-sm text-purple-600">
//                     <li className="flex items-center space-x-2">
//                         <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-2.414-2.414A1 1 0 0015.586 6H7a2 2 0 00-2 2v11a2 2 0 002 2z"></path></svg>
//                         <span>policy_document_A.pdf</span>
//                     </li>
//                 </ul>
//             </div>

//             <button 
//                 className="mt-auto px-5 py-2 bg-purple-600 text-white text-base font-semibold rounded-lg hover:bg-purple-700 transition-colors shadow-md"
//                 onClick={() => console.log('Generating Summary...')}
//             >
//                 Generate Summary
//             </button>
//         </div>
//     );
// };

// export default UploadPolicySection;

// ...existing code...
import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';

const UploadPolicySection = ({ onSummary }) => {
    const [policyType, setPolicyType] = useState("health");
    const [file, setFile] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const onFile = (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        if (f.type !== "application/pdf") { setError("Only PDF allowed"); return; }
        setFile(f); setError("");
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const f = e.dataTransfer.files && e.dataTransfer.files[0];
        if (!f) return;
        if (f.type !== "application/pdf") { setError("Only PDF allowed"); return; }
        setFile(f); setError("");
    };

    const submit = async (ev) => {
        ev && ev.preventDefault();
        if (!file) { setError("Choose file"); return; }
        setLoading(true); setError("");
        try {
            const fd = new FormData();
            fd.append("policy_type", policyType);
            fd.append("file", file);
            const token = localStorage.getItem("access_token");
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            const res = await fetch("http://localhost:5000/api/llm/chatbot", {
                method: "POST",
                headers,
                body: fd
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || data.message || "Upload failed");
                return;
            }
            const s = data.summary || data;
            if (onSummary) onSummary(s, policyType);
            if (data.policy_number) localStorage.setItem("latest_policy_number", data.policy_number);
        } catch (e) {
            console.error(e); setError("Network error");
        } finally { setLoading(false); }
    };

    const clearAll = () => {
        setFile(null);
        setError("");
        if (onSummary) onSummary(null);
        localStorage.removeItem("latest_summary");
    };

    return (
        <form onSubmit={submit} className="flex flex-col h-full">
            <h2 className="text-xl font-semibold text-gray-700 mb-4">
                Upload Policy Document
            </h2>

            <div className="flex items-center gap-3 mb-4">
                <button type="button" onClick={()=>setPolicyType("health")} className={`px-3 py-1 rounded ${policyType==="health" ? "bg-indigo-600 text-white": "bg-gray-100 text-gray-700"}`}>Health</button>
                <button type="button" onClick={()=>setPolicyType("motor")} className={`px-3 py-1 rounded ${policyType==="motor" ? "bg-indigo-600 text-white": "bg-gray-100 text-gray-700"}`}>Motor</button>
            </div>

            <div
                className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl bg-indigo-50 text-center cursor-pointer hover:border-indigo-500 transition-all duration-150 mb-4"
                onClick={() => document.getElementById('file-upload')?.click()}
                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-indigo-500'); }}
                onDragLeave={(e) => { e.currentTarget.classList.remove('border-indigo-500'); }}
                onDrop={handleDrop}
            >
                <UploadCloud className="h-12 w-12 text-indigo-600 mb-2" />
                <p className="font-semibold text-indigo-800">Drag & Drop or <span className="underline">Click to Browse</span></p>
                <p className="mt-1 text-xs text-indigo-600">Supported format: PDF</p>
                <input type="file" id="file-upload" className="hidden" accept="application/pdf" onChange={onFile} />
                {file && <div className="mt-3 text-sm text-gray-700">Selected: <span className="font-mono">{file.name}</span></div>}
            </div>

            {error && <div className="text-red-600 text-sm mb-2">{error}</div>}

            <div className="mt-auto flex justify-between items-center">
                <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors">
                    {loading ? "Analyzing..." : "Generate Summary"}
                </button>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={clearAll} className="px-3 py-2 bg-gray-100 rounded hover:bg-gray-200">Clear</button>
                    <a
                        href="#"
                        onClick={(e) => {
                            e.preventDefault();
                            // download previously generated summary if any
                            const raw = localStorage.getItem("latest_summary");
                            if (!raw) return;
                            const blob = new Blob([raw], { type: "application/json" });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `policy-summary-${Date.now()}.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                        }}
                        className="px-3 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
                    >
                        Download as JSON
                    </a>
                </div>
            </div>
        </form>
    );
};

export default UploadPolicySection;
// ...existing code...