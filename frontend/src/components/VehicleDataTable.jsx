import React, { useState, useEffect } from "react";

const VehicleDataTable = ({ filters = {} }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // fields we don't want to show in table but should be exported
  const hiddenFields = new Set(["coverages", "inclusion", "exclusion", "health_freebie"]);

  // preferred order for visible columns
  const preferredOrder = [
    "veh_registration_no",
    "veh_make",
    "veh_model",
    "mfg_year",
    "fuel",
    "insurer",
    "premiumamount",
    "idv",
    "policy_start_date",
    "policy_end_date",
    "package_type",
  ];

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch("http://localhost:5000/api/motor/all")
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
    return () => {
      mounted = false;
    };
  }, []);

  const allKeys = rows.length > 0 ? Array.from(rows.reduce((s, r) => { Object.keys(r || {}).forEach(k => s.add(k)); return s; }, new Set())) : [];

  // compute visibleKeys: preferred order first (if present), then the rest, excluding hidden fields
  const visibleKeys = [
    ...preferredOrder.filter((k) => allKeys.includes(k) && !hiddenFields.has(k)),
    ...allKeys.filter((k) => !preferredOrder.includes(k) && !hiddenFields.has(k)),
  ];

  // search and filter logic
  const filteredData = rows.filter((item) => {
    // Search term filter
    let match = true;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const candidates = [
        item?.veh_registration_no,
        item?.policyNumber,
        item?.policy_number,
        item?.policy_no,
        item?.veh_model,
        item?.veh_make,
        item?.insurer,
      ];
      match = candidates.some((c) => (c ? String(c).toLowerCase().includes(q) : false));
    }
    // Filters from props
    if (filters.make && filters.make !== "All") {
      match = match && (item?.veh_make === filters.make);
    }
    if (filters.fuel && filters.fuel !== "All") {
      match = match && (item?.fuel === filters.fuel);
    }
    if (filters.rtoState && filters.rtoState !== "All") {
      match = match && (item?.rto_state === filters.rtoState || item?.rtoState === filters.rtoState);
    }
    if (filters.extractionDate) {
      match = match && (item?.extractionDate === filters.extractionDate || item?.extraction_date === filters.extractionDate);
    }
    if (filters.policyType && filters.policyType !== "All") {
      match = match && (item?.package_type === filters.policyType);
    }
    if (filters.insurer && filters.insurer !== "All") {
      match = match && (item?.insurer === filters.insurer);
    }
    return match;
  });

  // helpers
  const asDisplay = (v) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  };

  const exportCSV = (data, filename = "vehicle_data.csv") => {
    if (!data || data.length === 0) {
      // empty CSV
      const blob = new Blob([""], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    // gather all keys (include hidden fields)
    const keys = Array.from(data.reduce((s, r) => { Object.keys(r || {}).forEach(k => s.add(k)); return s; }, new Set()));
    const rowsCsv = [keys.join(",")].concat(
      data.map((row) =>
        keys
          .map((k) => {
            const v = row[k];
            const cell = (v === null || v === undefined) ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
            // escape quotes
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
    <div>
      <div className="flex justify-between mb-4">
        <input
          type="text"
          placeholder="Search by Vehicle / Policy / Make / Insurer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <div>
          <button
            onClick={() => exportCSV(rows, "vehicle_data_export.csv")}
            className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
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
            <thead className="bg-purple-50">
              <tr>
                {visibleKeys.map((header) => (
                  <th
                    key={header}
                    className={`px-6 py-3 text-left text-sm font-semibold text-purple-800 uppercase tracking-wider ${
                      header === "insurer" ? "w-56" : ""
                    }`}
                  >
                    {header.replace(/_/g, " ")}
                  </th>
                ))}
                <th className="px-6 py-3 text-left text-sm font-semibold text-purple-800 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {filteredData.map((row, index) => (
                <tr
                  key={index}
                  className={`${index % 2 === 0 ? "bg-white" : "bg-gray-50"} hover:bg-purple-50 transition-colors`}
                >
                  {visibleKeys.map((k) => (
                    <td
                      key={k}
                      className="px-6 py-4 text-gray-700 align-top h-24 overflow-hidden break-words"
                      title={asDisplay(row[k])}
                    >
                      {asDisplay(row[k])}
                    </td>
                  ))}

                  <td className="px-6 py-4 text-center">
                    <button className="text-gray-500 hover:text-purple-700 p-1 rounded-full hover:bg-purple-100 transition-colors">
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

export default VehicleDataTable;
