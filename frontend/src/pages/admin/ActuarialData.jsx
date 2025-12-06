import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../layout/AdminLayout";
import VehicleDataTable from "../../components/VehicleDataTable";
import HealthDataTable from "../../components/HealthDataTable";

const ActuarialData = () => {
  const navigate = useNavigate();

  // Add filter states
  const [motorFilters, setMotorFilters] = useState({
    make: "All",
    fuel: "All",
    rtoState: "All",
    extractionDate: "",
    policyType: "All",
    insurer: "All",
  });
  const [healthFilters, setHealthFilters] = useState({
    insurer: "All",
    state: "All",
    extractionDate: "",
    insuredAgeMin: "",
    insuredAgeMax: "",
    sumInsuredMin: "",
    sumInsuredMax: "",
    idvMin: "",
    idvMax: "",
  });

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
        {/* <button
          onClick={handleLogout}
          className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
        >
          Logout
        </button> */}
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
            {/* Removed Export button here */}
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-8">
            {/* Filters for Motor */}
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Make:</label>
              <select
                className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                value={motorFilters.make}
                onChange={(e) =>
                  setMotorFilters((f) => ({ ...f, make: e.target.value }))
                }
              >
                <option>All</option>
                <option>Toyota</option>
                <option>Honda</option>
                <option>Hyundai</option>
                {/* Add more as needed */}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Fuel Type:</label>
              <select
                className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                value={motorFilters.fuel}
                onChange={(e) =>
                  setMotorFilters((f) => ({ ...f, fuel: e.target.value }))
                }
              >
                <option>All</option>
                <option>Petrol</option>
                <option>Diesel</option>
                <option>Electric</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Policy Type:</label>
              <select
                className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                value={motorFilters.policyType}
                onChange={(e) =>
                  setMotorFilters((f) => ({ ...f, policyType: e.target.value }))
                }
              >
                <option>All</option>
                <option>Comprehensive</option>
                <option>Third Party</option>
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Insurance Company:</label>
              <select
                className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                value={motorFilters.insurer}
                onChange={(e) =>
                  setMotorFilters((f) => ({ ...f, insurer: e.target.value }))
                }
              >
                <option>All</option>
                <option>Bajaj Allianz</option>
                <option>HDFC ERGO</option>
                <option>Saral Bima</option>
              </select>
            </div>
          </div>

          {/* Table container with fixed height and scroll */}
          <div className="overflow-y-auto" style={{ maxHeight: "500px" }}>
            <VehicleDataTable filters={motorFilters} />
          </div>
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
            {/* Removed Export button here */}
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-8">
            {/* Keep only Insurer slicer for Health */}
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Insurer:</label>
              <select
                className="p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                value={healthFilters.insurer}
                onChange={(e) =>
                  setHealthFilters((f) => ({ ...f, insurer: e.target.value }))
                }
              >
                <option>All</option>
                <option>HDFC ERGO</option>
                <option>Star Health</option>
                <option>ICICI Lombard</option>
              </select>
            </div>

            {/* Removed state, extraction date and range inputs as requested */}
          </div>

          {/* Table container with fixed height and scroll */}
          <div className="overflow-y-auto" style={{ maxHeight: "500px" }}>
            <HealthDataTable filters={healthFilters} />
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};

export default ActuarialData;
