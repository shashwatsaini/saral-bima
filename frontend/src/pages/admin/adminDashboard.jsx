import React from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../layout/AdminLayout';
import CustomerDemographics from '../../components/CustomerDemographics';
import PolicyTypesChart from '../../components/PolicyTypesChart';
import UploadFrequency from '../../components/UploadFrequency';
import EngagementRate from '../../components/EngagementRate';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const access = localStorage.getItem("access_token");
      const refresh = localStorage.getItem("refresh_token");
      await fetch("http://localhost:5000/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(access ? { Authorization: `Bearer ${access}` } : {})
        },
        body: JSON.stringify({ refresh_token: refresh })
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
            Real-time Analytics Dashboard
          </h1>
          <p className="text-sm text-gray-500">
            Data updates daily at midnight.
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
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            ></path>
          </svg>
          {/* Logout placed as last option in the top area */}
          <button
            onClick={handleLogout}
            className="ml-4 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 grid-rows-2 gap-6 h-[calc(100vh-8rem)]">
        <div className="bg-white p-6 rounded-xl shadow-md flex items-center justify-center">
          <CustomerDemographics />
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md flex items-center justify-center">
          <PolicyTypesChart />
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md flex items-center justify-center">
          <UploadFrequency />
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md flex items-center justify-center">
          <EngagementRate />
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
