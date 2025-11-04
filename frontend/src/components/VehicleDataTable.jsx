import React, { useState } from "react";

const data = [
  {
    userID: "U001",
    policyNumber: "VH001",
    vehicleNumber: "MH04AB1234",
    make: "Toyota",
    model: "Corolla",
    fuelType: "Petrol",
    rtoState: "Maharashtra",
    age: 5,
    IDV: "₹15,00,000",
    Premium: "₹15,000",
    policyType: "Comprehensive",
    competitor: "Bajaj Allianz",
    policyendDate: "2025-01-01",
    extractionDate: "2024-03-15",
  },
  {
    userID : "U004",
    policyNumber: "VH002",
    vehicleNumber: "DL01CD5678",
    make: "Honda",
    model: "Civic",
    fuelType: "Petrol",
    rtoState: "Delhi",
    age: 3,
    IDV: "₹5,00,000",
    Premium: "₹5,000",
    policyType: "Third Party",
    competitor: "HDFC ERGO",
    policyendDate: "2024-12-13",
    extractionDate: "2024-03-14",
  },
  {
    userID: "U007",
    policyNumber: "VH003",
    vehicleNumber: "KA05EF9012",
    make: "Hyundai",
    model: "Creta",
    fuelType: "Diesel",
    rtoState: "Karnataka",
    age: 2,
    IDV: "₹8,00,000",
    Premium: "₹2,000",
    policyType: "Comprehensive",
    competitor: "Our Company",
    policyendDate: "2025-10-24",
    extractionDate: "2024-03-13",
  },
];

const VehicleDataTable = () => {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = data.filter(
    (item) =>
      item.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPolicyBadge = (policy) => {
    const isComprehensive = policy.includes("Comprehensive");
    return (
      <span
        className={`px-2 py-1 text-xs font-semibold rounded-full ${
          isComprehensive
            ? "bg-blue-50 text-blue-700 border border-blue-200"
            : "bg-purple-50 text-purple-700 border border-purple-200"
        }`}
      >
        {policy}
      </span>
    );
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <input
          type="text"
          placeholder="Search by Policy or Vehicle Number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-purple-50">
            <tr>
              {["User ID",
                "Policy Number",
                "Vehicle Number",
                "Make",
                "Model",
                "Fuel Type",
                "RTO State",
                "Age (Years)",
                "IDV",
                "Premium Amount",
                "Policy Type",
                "Insurance Company",
                "Policy End Date",
                "Extraction Date",
                "Actions",
              ].map((header) => (
                <th
                  key={header}
                  className={`px-6 py-3 text-left text-sm font-semibold text-purple-800 uppercase tracking-wider ${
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
                } hover:bg-purple-50 transition-colors`}
              >

                <td className="px-6 py-4 text-gray-700">{row.userID}</td>
                <td className="px-6 py-4 text-gray-700">{row.policyNumber}</td>
                <td className="px-6 py-4 text-gray-700">{row.vehicleNumber}</td>
                <td className="px-6 py-4 text-gray-700">{row.make}</td>
                <td className="px-6 py-4 text-gray-700">{row.model}</td>
                <td className="px-6 py-4 text-gray-700">{row.fuelType}</td>
                <td className="px-6 py-4 text-gray-700">{row.rtoState}</td>
                <td className="px-6 py-4 text-gray-700">{row.age}</td>
                <td className="px-6 py-4 text-gray-700">{row.IDV}</td>
                <td className="px-6 py-4 text-gray-700">{row.Premium}</td>
                <td className="px-6 py-4">{getPolicyBadge(row.policyType)}</td>
                <td className="px-6 py-4 text-gray-700">{row.competitor}</td>
                <td className="px-6 py-4 text-gray-700">{row.policyendDate}</td>
                <td className="px-6 py-4 text-gray-700">{row.extractionDate}</td>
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
      </div>
    </div>
  );
};

export default VehicleDataTable;
