import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "../pages/loginPage";
import SignupPage from "../pages/signupPage";
import { UploadPolicy } from "../pages/user/UploadPolicy";
import AdminDashboard from "../pages/admin/adminDashboard";
import ActuarialData from "../pages/admin/ActuarialData";
// import PolicyAnalysis from "../pages/admin/PolicyAnalysis";
import PolicySummary from "../pages/admin/PolicySummary";
import Escalations from "../pages/admin/Escalations";
import { HealthPolicyDashboard } from "../pages/user/HealthPolicyDashboard";
import { PolicyDetailHealthDashboard } from "../pages/user/policyDetailHealthDashboard";
import { MotorPolicyDashboard } from "../pages/user/MotorPolicyDashboard";
import { PolicyDetailMotorDashboard } from "../pages/user/policyDetailMotorDashboard";
import AgentPolicySummary from "../pages/agent/AgentPolicySummary"; // new agent page
import LandingPage from "../components/LandingPage";

export default function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<SignupPage />} />
                <Route path="/admin-dashboard" element={<AdminDashboard />} />
                <Route path="/admin-actuarial" element={<ActuarialData />} />
                {/* <Route path="/admin-policy_analysis" element={<PolicyAnalysis />} /> */}
                <Route path="/admin-policy-summary" element={<PolicySummary />} />
                <Route path="/admin-escalations" element={<Escalations />} />
                <Route path="/upload-policy" element={<UploadPolicy />} />
                <Route path="/agent-policy-summary" element={<AgentPolicySummary />} />
                <Route path="/health-policy-dashboard" element={<HealthPolicyDashboard />} />
                <Route path="/motor-policy-dashboard" element={<MotorPolicyDashboard />} />
                <Route path="/policy-detail-health" element={<PolicyDetailHealthDashboard />} />
                <Route path="/policy-detail-motor" element={<PolicyDetailMotorDashboard />} />
            </Routes>
        </BrowserRouter>
    );
}
