import React, { useState } from "react";

const initialData = [
  {
    userId: "U001",
    policyNumber: "HL12345",
    insurer: "HDFC ERGO",
    planName: "Optima Restore",
    insuredAge: 35,
    sumInsured: "₹5,00,000",
    waitingPeriod: "3 Years",
    premium: "₹10,500",
    policyEndDate: "2026-03-15",
    state: "Maharashtra",
    extractionDate: "2024-03-15",
  },
  {
    userId: "U002",
    policyNumber: "HL67890",
    insurer: "Star Health",
    planName: "Family Health Optima",
    insuredAge: 42,
    sumInsured: "₹10,00,000",
    waitingPeriod: "2 Years",
    premium: "₹12,000",
    policyEndDate: "2025-12-22",
    state: "Karnataka",
    extractionDate: "2024-03-14",
  },
  {
    userId: "U003",
    policyNumber: "HL54321",
    insurer: "ICICI Lombard",
    planName: "Complete Health Plus",
    insuredAge: 29,
    sumInsured: "₹7,50,000",
    waitingPeriod: "1 Year",
    premium: "₹9,800",
    policyEndDate: "2026-05-20",
    state: "Delhi",
    extractionDate: "2024-03-13",
  },
];

const HealthDataTable = () => {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = initialData.filter(
    (item) =>
      item.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.userId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="mb-12">

      <div className="flex justify-end mb-4">
        <input
          type="text"
          placeholder="Search by User ID or Policy Number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-green-50">
            <tr>
              {[
                "User ID",
                "Policy Number",
                "Insurer",
                "Plan Name",
                "Insured Age",
                "Sum Insured",
                "Waiting Period",
                "Premium",
                "Policy End Date",
                "State",
                "Extraction Date",
                "Actions",
              ].map((header) => (
                <th
                  key={header}
                  className={`px-6 py-3 text-left text-sm font-semibold text-green-800 uppercase tracking-wider ${
                    header === "Actions" ? "text-center" : ""
                  }`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {filteredData.map((row, index) => (
              <tr
                key={index}
                className={`${
                  index % 2 === 0 ? "bg-white" : "bg-gray-50"
                } hover:bg-green-50 transition-colors`}
              >
                <td className="px-6 py-4 text-gray-900 font-medium">
                  {row.userId}
                </td>
                <td className="px-6 py-4 text-gray-700">{row.policyNumber}</td>
                <td className="px-6 py-4 text-gray-700">{row.insurer}</td>
                <td className="px-6 py-4 text-gray-700">{row.planName}</td>
                <td className="px-6 py-4 text-gray-700">{row.insuredAge}</td>
                <td className="px-6 py-4 text-gray-700">{row.sumInsured}</td>
                <td className="px-6 py-4 text-gray-700">{row.waitingPeriod}</td>
                <td className="px-6 py-4 text-gray-700">{row.premium}</td>
                <td className="px-6 py-4 text-gray-700">{row.policyEndDate}</td>
                <td className="px-6 py-4 text-gray-700">{row.state}</td>
                <td className="px-6 py-4 text-gray-700">{row.extractionDate}</td>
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
      </div>
    </div>
  );
};

export default HealthDataTable;
