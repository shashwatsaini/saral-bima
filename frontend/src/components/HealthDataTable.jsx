import React, { useState, useEffect } from "react";

const HealthDataTable = ({ filters = {} }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // fields to hide from table but include in export
  const hiddenFields = new Set([
    "coverages",
    "inclusion",
    "exclusion",
    "health_freebie",
    // hide waiting period from table but include in export
    "waiting_period",
    "waitingPeriod",
  ]);

  // preferred visible order (will be filtered by what's actually returned)
  const preferredOrder = [
    "policy_number",
    "userId",
    "insurer",
    "plan_name",
    "insured_age",
    "sum_insured",
    "premium",
    "policy_end_date",
    "extractionDate",
  ];

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch("http://localhost:5000/api/health/get/all")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!mounted) return;
        setRows(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => (mounted = false);
  }, []);

  const allKeys = rows.length > 0 ? Array.from(rows.reduce((s, r) => { Object.keys(r || {}).forEach(k => s.add(k)); return s; }, new Set())) : [];

  const visibleKeys = [
    ...preferredOrder.filter((k) => allKeys.includes(k) && !hiddenFields.has(k)),
    ...allKeys.filter((k) => !preferredOrder.includes(k) && !hiddenFields.has(k)),
  ];

  const filteredData = rows.filter((item) => {
    let match = true;
    // Search term filter
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const candidates = [
        item?.policy_number,
        item?.policyNumber,
        item?.userId,
        item?.policyholder_name,
        item?.insurer,
      ];
      match = candidates.some((c) => (c ? String(c).toLowerCase().includes(q) : false));
    }
    // Filters from props
    if (filters.insurer && filters.insurer !== "All") {
      match = match && (item?.insurer === filters.insurer);
    }
    if (filters.state && filters.state !== "All") {
      match = match && (item?.state === filters.state);
    }
    if (filters.extractionDate) {
      match = match && (item?.extractionDate === filters.extractionDate || item?.extraction_date === filters.extractionDate);
    }
    // Range filters
    if (filters.insuredAgeMin) {
      match = match && (Number(item?.insured_age || item?.insuredAge || 0) >= Number(filters.insuredAgeMin));
    }
    if (filters.insuredAgeMax) {
      match = match && (Number(item?.insured_age || item?.insuredAge || 0) <= Number(filters.insuredAgeMax));
    }
    if (filters.sumInsuredMin) {
      match = match && (Number(item?.sum_insured || item?.sumInsured || 0) >= Number(filters.sumInsuredMin));
    }
    if (filters.sumInsuredMax) {
      match = match && (Number(item?.sum_insured || item?.sumInsured || 0) <= Number(filters.sumInsuredMax));
    }
    if (filters.idvMin) {
      match = match && (Number(item?.idv || 0) >= Number(filters.idvMin));
    }
    if (filters.idvMax) {
      match = match && (Number(item?.idv || 0) <= Number(filters.idvMax));
    }
    return match;
  });

  const asDisplay = (v) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  };

  const exportCSV = (data, filename = "health_data_export.csv") => {
    if (!data || data.length === 0) {
      const blob = new Blob([""], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const keys = Array.from(data.reduce((s, r) => { Object.keys(r || {}).forEach(k => s.add(k)); return s; }, new Set()));
    const rowsCsv = [keys.join(",")].concat(
      data.map((row) =>
        keys
          .map((k) => {
            const v = row[k];
            const cell = (v === null || v === undefined) ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
            return `"${cell.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
    );
    const blob = new Blob([rowsCsv.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mb-12">
      <div className="flex justify-between mb-4">
        <input
          type="text"
          placeholder="Search by Policy / User ID / Insurer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        <div>
          <button
            onClick={() => exportCSV(rows, "health_data_export.csv")}
            className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Export Data
          </button>
        </div>
      </div>

      {/* Table container is scrollable in parent */}
      <div className="border border-gray-200 rounded-lg">
        {loading ? (
          <div className="p-4">Loading...</div>
        ) : error ? (
          <div className="p-4 text-red-600">Error: {error}</div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-green-50">
              <tr>
                {visibleKeys.map((header) => (
                  <th
                    key={header}
                    className={`px-6 py-3 text-left text-sm font-semibold text-green-800 uppercase tracking-wider`}
                  >
                    {header.replace(/_/g, " ")}
                  </th>
                ))}
                <th className="px-6 py-3 text-left text-sm font-semibold text-green-800 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {filteredData.map((row, index) => (
                <tr
                  key={index}
                  className={`${index % 2 === 0 ? "bg-white" : "bg-gray-50"} hover:bg-green-50 transition-colors`}
                >
                  {visibleKeys.map((k) => (
                    // enforce equal row height, allow wrapping, hide overflow, show full text on hover
                    <td
                      key={k}
                      className="px-6 py-4 text-gray-900 font-medium align-top h-24 overflow-hidden break-words"
                      title={asDisplay(row[k])}
                    >
                      {asDisplay(row[k])}
                    </td>
                  ))}
                  <td className="px-6 py-4 text-center">
                    <button className="text-gray-500 hover:text-green-700 p-1 rounded-full hover:bg-green-100 transition-colors">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                        ></path>
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default HealthDataTable;
