import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../layout/AdminLayout';
import CustomerDemographics from '../../components/CustomerDemographics';
import PolicyTypesChart from '../../components/PolicyTypesChart';
import UploadFrequency from '../../components/UploadFrequency';
import EngagementRate from '../../components/EngagementRate';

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
        <button
          onClick={handleLogout}
          className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
        >
          Logout
        </button>
      </div>

      {loadingAnalytics && (
        <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm mb-6">
          Loading analytics...
        </div>
      )}

      {/* Improved layout: responsive grid with better proportions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 auto-rows-max">
        
        {/* Top row: Key metrics (1 col span) */}
        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-md min-h-64">
          {loadingAnalytics ? (
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 rounded w-full mt-4"></div>
              <div className="h-6 bg-gray-200 rounded w-1/3"></div>
            </div>
          ) : analytics ? (
            <div className="space-y-6">
              <div>
                <div className="text-sm font-medium text-gray-600 mb-1">Total Users</div>
                <div className="text-3xl font-bold text-indigo-600">{analytics.total_users || 0}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-600 mb-1">Active Users (30d)</div>
                <div className="text-2xl font-semibold text-gray-800">{analytics.active_users_30d || 0}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-600 mb-1">Engagement Rate</div>
                <div className="text-2xl font-semibold text-green-600">
                  {analytics.engagement_rate ? `${(parseFloat(analytics.engagement_rate) * 100).toFixed(2)}%` : 'N/A'}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-gray-500 text-sm">No analytics available</div>
          )}
        </div>

        {/* Top row: Policy Types (2 col span) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-xl shadow-md min-h-64">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <PolicyTypesChart data={analytics?.policy_type_counts} />
          )}
        </div>

        {/* Top row: Engagement Rate (2 col span) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl shadow-md min-h-64">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <EngagementRate engagement={analytics?.engagement_rate} />
          )}
        </div>

        {/* Bottom row: Upload Frequency (full width) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-xl shadow-md min-h-72">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-72">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <UploadFrequency uploads={analytics?.uploads_per_day} />
          )}
        </div>

        {/* Bottom row: Customer Demographics (full width) */}
        <div className="lg:col-span-6 bg-white p-6 rounded-xl shadow-md min-h-72">
          {loadingAnalytics ? (
            <div className="flex items-center justify-center h-72">
              <div className="animate-pulse text-gray-400">Loading...</div>
            </div>
          ) : (
            <CustomerDemographics data={analytics?.demographics} />
          )}
        </div>

      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
