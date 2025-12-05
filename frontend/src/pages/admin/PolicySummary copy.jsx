// import React, { useState } from "react";
// import AdminLayout from "../../layout/AdminLayout";
// import { UploadCloud } from "lucide-react";

// /*
//   PolicySummary - UI uses UploadPolicySection & PolicySummaryDisplay local components.
//   Keeps search box as requested.
// */
// export default function PolicySummary() {
//   const [summary, setSummary] = useState(() => {
//     try { return JSON.parse(localStorage.getItem("latest_summary") || "null"); } catch { return null; }
//   });

//   return (
//     <AdminLayout>
//       <div className="flex justify-between items-center mb-6">
//         <div>
//           <h1 className="text-2xl font-bold text-gray-800">
//             Policy Summary Generation
//           </h1>
//           <p className="text-sm text-gray-500">
//             Generate concise summaries from uploaded policy documents.
//           </p>
//         </div>
//         <div className="relative">
//           <input 
//             type="text" 
//             placeholder="Search policies, customers, etc..." 
//             className="p-2 pl-10 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-purple-500"
//           />
//           <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
//         </div>
//       </div>

//       <div className="grid grid-cols-3 gap-6">
//         <div className="col-span-1 bg-white p-6 rounded-xl shadow-md min-h-[70vh]">
//           <UploadPolicySection onSummary={(s, product) => {
//             setSummary(s);
//             if (product) localStorage.setItem("latest_product", product);
//             if (s && typeof s === "object") localStorage.setItem("latest_summary", JSON.stringify(s));
//           }} />
//         </div>

//         <div className="col-span-2 bg-white p-6 rounded-xl shadow-md min-h-[70vh]">
//           <PolicySummaryDisplay summary={summary} />
//         </div>
//       </div>
//     </AdminLayout>
//   );
// }

// /* Local UploadPolicySection - same as agent but kept here to avoid new files */
// function UploadPolicySection({ onSummary }) {
//   const [policyType, setPolicyType] = useState("health");
//   const [file, setFile] = useState(null);
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   const onFile = (e) => {
//     const f = e.target.files && e.target.files[0];
//     if (!f) return;
//     if (f.type !== "application/pdf") { setError("Only PDF allowed"); return; }
//     setFile(f); setError("");
//   };

//   const submit = async (ev) => {
//     ev.preventDefault();
//     if (!file) { setError("Choose file"); return; }
//     setLoading(true); setError("");
//     try {
//       const fd = new FormData();
//       fd.append("policy_type", policyType);
//       fd.append("file", file);
//       const token = localStorage.getItem("access_token");
//       const headers = token ? { Authorization: `Bearer ${token}` } : {};
//       const res = await fetch("http://localhost:5000/api/llm/chatbot", {
//         method: "POST",
//         headers,
//         body: fd
//       });
//       const data = await res.json();
//       if (!res.ok) {
//         setError(data.error || data.message || "Upload failed");
//         return;
//       }
//       const s = data.summary || data;
//       onSummary(s, policyType);
//       if (data.policy_number) localStorage.setItem("latest_policy_number", data.policy_number);
//     } catch (e) {
//       console.error(e); setError("Network error");
//     } finally { setLoading(false); }
//   };

//   return (
//     <form onSubmit={submit} className="space-y-4">
//       <div className="flex items-center gap-3">
//         <button type="button" onClick={()=>setPolicyType("health")} className={`px-3 py-1 rounded ${policyType==="health" ? "bg-indigo-600 text-white": "bg-gray-100"}`}>Health</button>
//         <button type="button" onClick={()=>setPolicyType("motor")} className={`px-3 py-1 rounded ${policyType==="motor" ? "bg-indigo-600 text-white": "bg-gray-100"}`}>Motor</button>
//       </div>

//       <div className="text-center">
//         <UploadCloud className="h-12 w-12 text-indigo-500 mx-auto mb-3" />
//         <input type="file" accept="application/pdf" onChange={onFile} className="w-full" />
//       </div>

//       <div className="flex justify-between items-center">
//         <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded">
//           {loading ? "Analyzing..." : "Generate Summary"}
//         </button>
//         <button type="button" onClick={()=>{ setFile(null); onSummary(null); localStorage.removeItem("latest_summary"); }} className="px-3 py-2 bg-gray-100 rounded">Clear</button>
//       </div>
//     </form>
//   );
// }

// /* Local PolicySummaryDisplay - same as agent version */
// function PolicySummaryDisplay({ summary }) {
//   if (!summary) return <div className="text-sm text-gray-500">No summary yet. Upload a policy to generate.</div>;

//   const isHealth = (localStorage.getItem("latest_product") || "").toLowerCase() === "health";
//   if (isHealth) {
//     const s = summary;
//     const cov = Array.isArray(s.coverages) ? s.coverages : (typeof s.coverages === "string" ? s.coverages.split(",") : []);
//     return (
//       <div>
//         <h3 className="text-lg font-semibold mb-3">Health Policy Summary</h3>
//         <div className="space-y-2 text-sm text-gray-700">
//           <div><strong>Policy Number:</strong> {s.policy_number || "-"}</div>
//           <div><strong>Insurer:</strong> {s.insurer || "-"}</div>
//           <div><strong>Holder:</strong> {s.policy_holder_name || s.policyholder_name || "-"}</div>
//           <div><strong>Sum Insured:</strong> {s.suminsured || s.sum_insured || "-"}</div>
//           <div><strong>Premium:</strong> {s.premiumamount || s.premium || "-"}</div>
//           <div><strong>Coverages:</strong> {cov.join(", ")}</div>
//           <div><strong>Policy Start:</strong> {s.policy_start_date || "-"}</div>
//           <div><strong>Policy End:</strong> {s.policy_end_date || "-"}</div>
//         </div>
//       </div>
//     );
//   } else {
//     const s = summary;
//     const cov = Array.isArray(s.coverages) ? s.coverages : (typeof s.coverages === "string" ? s.coverages.split(",") : []);
//     return (
//       <div>
//         <h3 className="text-lg font-semibold mb-3">Motor Policy Summary</h3>
//         <div className="space-y-2 text-sm text-gray-700">
//           <div><strong>Policy Number:</strong> {s.policy_number || "-"}</div>
//           <div><strong>Insurer:</strong> {s.insurer || "-"}</div>
//           <div><strong>Vehicle:</strong> {(s.veh_make || s.vehMake || "-") + " " + (s.veh_model || s.vehModel || "-")}</div>
//           <div><strong>Reg No:</strong> {s.veh_registration_no || s.veh_reg_no || "-"}</div>
//           <div><strong>IDV:</strong> {s.idv || "-"}</div>
//           <div><strong>Premium:</strong> {s.premiumamount || s.premium || "-"}</div>
//           <div><strong>Coverages:</strong> {cov.join(", ")}</div>
//           <div><strong>Policy Start:</strong> {s.policy_start_date || "-"}</div>
//           <div><strong>Policy End:</strong> {s.policy_end_date || "-"}</div>
//         </div>
//       </div>
//     );
//   }
// }