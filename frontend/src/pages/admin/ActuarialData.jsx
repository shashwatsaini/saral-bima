import React from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../layout/AdminLayout";
import VehicleDataTable from "../../components/VehicleDataTable";
import HealthDataTable from "../../components/HealthDataTable";
import { Download } from "lucide-react";

const ActuarialData = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const access = localStorage.getItem("access_token");
      const refresh = localStorage.getItem("refresh_token");
      await fetch("http://localhost:5000/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(access ? { Authorization: `Bearer ${access}` } : {}),
        },
        body: JSON.stringify({ refresh_token: refresh }),
      });
    } catch (e) {
      // ignore
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user_id");
      localStorage.removeItem("role");
      navigate("/login");
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Actuarial Data Dashboard
          </h1>
          <p className="text-sm text-gray-500">
            Extracted competitor and own company policy data for analysis.
          </p>
        </div>
        <div className="relative">
          <input
            type="text"
            placeholder="Search policies, customers, etc..."
            className="p-2 pl-10 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <button
            onClick={handleLogout}
            className="ml-4 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md min-h-[85vh] space-y-12">
        {/* ================= Motor Policy Section ================= */}
        <section>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-700">
                Motor Policy Data
              </h2>
              <p className="text-sm text-gray-500">
                Competitor and own company motor policy dataset
              </p>
            </div>
            <button className="flex items-center px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 text-gray-700 text-sm">
              <Download className="w-4 h-4 mr-1" />
              Export
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-8">
            {["Make", "Fuel Type", "RTO State", "Extraction Date", "Policy Type", "Insurance Company"].map(
              (label) => (
                <div key={label} className="flex items-center space-x-2">
                  <label className="text-sm text-gray-600">{label}:</label>
                  {label === "Extraction Date" ? (
                    <input
                      type="date"
                      className="p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500"
                    />
                  ) : (
                    <select className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500">
                      <option>All</option>
                      <option>Option 1</option>
                      <option>Option 2</option>
                    </select>
                  )}
                </div>
              )
            )}
          </div>

          <VehicleDataTable />
        </section>

        <div className="border-t border-gray-200 my-6"></div>

        {/* ================= Health Policy Section ================= */}
        <section>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-700">
                Health Policy Data
              </h2>
              <p className="text-sm text-gray-500">
                Competitor and own company health insurance dataset
              </p>
            </div>
            <button className="flex items-center px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 text-gray-700 text-sm">
              <Download className="w-4 h-4 mr-1" />
              Export
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-8">
            {["Insurer", "State"].map((label) => (
              <div key={label} className="flex items-center space-x-2">
                <label className="text-sm text-gray-600">{label}:</label>
                <select className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500">
                  <option>All</option>
                  <option>Option 1</option>
                  <option>Option 2</option>
                </select>
              </div>
            ))}

            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Extraction Date:</label>
              <input
                type="date"
                className="p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {[
              { label: "Insured Age", placeholder: "Age" },
              { label: "Sum Insured", placeholder: "₹" },
              { label: "IDV", placeholder: "₹" },
            ].map(({ label, placeholder }) => (
              <div key={label} className="flex items-center space-x-2">
                <label className="text-sm text-gray-600">{label}:</label>
                <div className="flex space-x-1">
                  <input
                    type="number"
                    placeholder={`Min ${placeholder}`}
                    className="p-2 border border-gray-300 rounded-lg w-20 text-sm focus:ring-2 focus:ring-purple-500"
                  />
                  <span className="text-gray-500">-</span>
                  <input
                    type="number"
                    placeholder={`Max ${placeholder}`}
                    className="p-2 border border-gray-300 rounded-lg w-20 text-sm focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            ))}
          </div>

          <HealthDataTable />
        </section>
      </div>
    </AdminLayout>
  );
};

export default ActuarialData;
