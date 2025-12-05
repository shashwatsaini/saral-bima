import React, { useState, useEffect } from 'react';
import AdminLayout from '../../layout/AdminLayout';
import StatsCard from '../../components/StatsCard'; 
import EscalationTable from '../../components/EscalationTable'; 

const Escalations = () => {
  const [statsData, setStatsData] = useState([
    { label: "Total Cases", value: "—", color: "text-purple-700" },
    { label: "Open Cases", value: "—", color: "text-red-600" },
    { label: "Resolved Cases", value: "—", color: "text-green-600" },
    { label: "Closed Cases", value: "—", color: "text-blue-600" },
  ]);
  const [escalations, setEscalations] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");

  // Fetch stats on mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const res = await fetch("http://localhost:5000/api/escalations/stats", {
          headers: { Authorization: token ? `Bearer ${token}` : undefined }
        });
        if (!res.ok) {
          console.error("Failed to fetch stats");
          setLoadingStats(false);
          return;
        }
        const data = await res.json();
        setStatsData([
          { label: "Total Cases", value: data.total_escalations || 0, color: "text-purple-700" },
          { label: "Open Cases", value: data.open_escalations || 0, color: "text-red-600" },
          { label: "Resolved Cases", value: data.resolved_escalations || 0, color: "text-green-600" },
          { label: "Closed Cases", value: data.closed_escalations || 0, color: "text-blue-600" },
        ]);
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoadingStats(false);
      }
    };
    fetchStats();
  }, []);

  // Fetch escalation data for export
  useEffect(() => {
    const fetchEscalations = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/escalations/get/all");
        if (!res.ok) return;
        const data = await res.json();
        setEscalations(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching escalations:", err);
      }
    };
    fetchEscalations();
  }, []);

  // Export to CSV (Excel-compatible)
  const exportToCSV = () => {
    if (!escalations || escalations.length === 0) {
      alert("No data to export");
      return;
    }

    const keys = Array.from(
      escalations.reduce((s, r) => {
        Object.keys(r || {}).forEach(k => s.add(k));
        return s;
      }, new Set())
    );

    const csvRows = [keys.join(",")].concat(
      escalations.map((row) =>
        keys
          .map((k) => {
            const v = row[k];
            const cell = v === null || v === undefined ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
            return `"${cell.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
    );

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `escalations-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Escalation Database
        </h1>
        {/* <div className="relative">
          <input 
            type="text" 
            placeholder="Search cases, customers, etc..." 
            className="p-2 pl-10 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        </div> */}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {statsData.map((stat, index) => (
          <StatsCard key={index} {...stat} loading={loadingStats} />
        ))}
      </div>

      <div className="flex justify-between items-center mb-6 p-4 bg-white rounded-xl shadow-md">
        <div className="flex space-x-3">
          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-600 font-medium">Case Status</label>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-2 border border-gray-300 rounded-lg bg-white appearance-none cursor-pointer text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="All">All</option>
              <option value="Open">Open</option>
              <option value="Resolved">Resolved</option>
              <option value="Investigating">Investigating</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>
        
        <button 
          onClick={exportToCSV}
          className="flex items-center px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors shadow-md text-sm"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          Export Data
        </button>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md min-h-[50vh]">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">Escalation Cases</h2>
        <EscalationTable statusFilter={statusFilter} />
      </div>
    </AdminLayout>
  );
};

export default Escalations;