import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../layout/AdminLayout';
import CustomerDemographics from '../../components/CustomerDemographics';
import PolicyTypesChart from '../../components/PolicyTypesChart';
import UploadFrequency from '../../components/UploadFrequency';
// import EngagementRate from '../../components/EngagementRate'; // commented out per request

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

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

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoadingAnalytics(true);
      try {
        const token = localStorage.getItem("access_token");
        const res = await fetch("http://localhost:5000/api/display/analytics", {
          headers: { Authorization: token ? `Bearer ${token}` : undefined }
        });
        if (!res.ok) {
          setAnalytics(null);
          return;
        }
        const body = await res.json();
        setAnalytics(body);
      } catch (e) {
        console.error("Error loading analytics", e);
      } finally {
        setLoadingAnalytics(false);
      }
    };
    fetchAnalytics();
  }, []);

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Real-time Analytics Dashboard
          </h1>
          <p className="text-sm text-gray-500">
            User Usage Analytics
          </p>
        </div>
        {/* <button
          onClick={handleLogout}
          className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
        >
          Logout
        </button> */}
      </div>

      {loadingAnalytics && (
        <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm mb-6">
          Loading analytics...
        </div>
      )}

      {/* updated layout: top row has two equal cards, bottom has full-width chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 auto-rows-max">
        
        {/* Policy Types (left, top) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-xl shadow-md min-h-72">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <PolicyTypesChart data={analytics?.policy_type_counts} />
          )}
        </div>

        {/* Customer Demographics (right, top) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-xl shadow-md min-h-72">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <CustomerDemographics data={analytics?.demographics} />
          )}
        </div>

        {/* EngagementRate removed/commented out - kept here as reference if needed later */}
        {/*
        <div className="lg:col-span-5 bg-white p-6 rounded-xl shadow-md min-h-64">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <EngagementRate engagement={analytics?.engagement_rate} />
          )}
        </div>
        */}

        {/* Upload Frequency (full width below) */}
        <div className="lg:col-span-12 bg-white p-6 rounded-xl shadow-md min-h-72">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-72">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <UploadFrequency uploads={analytics?.uploads_per_day} />
          )}
        </div>

      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
