import React, { useState } from "react";
import AdminLayout from "../../layout/AgentLayout";
import UploadPolicySection from "../../components/UploadPolicySection";
import PolicySummaryDisplay from "../../components/PolicySummaryDisplay";

export default function PolicySummary() {
  const [summary, setSummary] = useState(() => {
    try { return JSON.parse(localStorage.getItem("latest_summary") || "null"); } catch { return null; }
  });

  const handleSummary = (s, product) => {
    setSummary(s);
    if (product) localStorage.setItem("latest_product", product);
    if (s && typeof s === "object") localStorage.setItem("latest_summary", JSON.stringify(s));
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Policy Summary Generation
          </h1>
          <p className="text-sm text-gray-500">
            Generate concise summaries from uploaded policy documents.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-1 bg-white p-6 rounded-xl shadow-md min-h-[70vh]">
          <UploadPolicySection onSummary={handleSummary} />
        </div>

        <div className="col-span-2 bg-white p-6 rounded-xl shadow-md min-h-[70vh]">
          <PolicySummaryDisplay summary={summary} />
        </div>
      </div>
    </AdminLayout>
  );
}