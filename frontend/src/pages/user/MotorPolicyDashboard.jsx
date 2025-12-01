import React, { useEffect, useState, useRef } from 'react';
import { UserLayout } from '../../layout/UserLayout';
import { CarFront, Car, Building2, Send, Bot, ShieldCheck, HeartPulse } from 'lucide-react';
import { MotorPolicyDetailsCard } from '../../components/MotorPolicyDetailsCard';

export const MotorPolicyDashboard = () => {
  const [policy, setPolicy] = useState(null);
  const [userFirstName, setUserFirstName] = useState("User");
  const ensureArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try { return JSON.parse(v); } catch { return typeof v === "string" ? v.split(",").map(s=>s.trim()) : [String(v)]; }
  };

  useEffect(() => {
    const tryLocal = () => {
      try {
        const raw = localStorage.getItem("latest_summary");
        const prod = localStorage.getItem("latest_product");
        if (raw && prod === "motor") {
          const s = JSON.parse(raw);
          const mapped = {
            PolicyHolderName: s.policy_holder_name || s.policyholder_name || s.policy_holder || "",
            PolicyHolderAddress: s.policy_holder_address || s.policyHolderAddress || "",
            VehRegistrationNo: s.veh_registration_no || s.veh_reg_no || "",
            VehMake: s.veh_make || s.vehMake || "",
            VehModel: s.veh_model || s.vehModel || "",
            MfgYear: s.mfg_year || s.mfgYear || "",
            Fuel: s.fuel || "",
            IDV: s.idv || s.IDV || 0,
            NCB: s.ncb || "",
            PackageType: s.package_type || s.packageType || "",
            PolicyStartDate: s.policy_start_date || "",
            PolicyEndDate: s.policy_end_date || "",
            PremiumAmount: s.premiumamount || s.premium || 0,
            OD_Premium: s.od_premium || 0,
            TP_Premium: s.tp_premium || 0,
            Insurer: s.insurer || "",
            Coverages: ensureArray(s.coverages)
          };
          setPolicy(mapped);
          if (mapped.PolicyHolderName) setUserFirstName(mapped.PolicyHolderName.split(" ")[0]);
          return true;
        }
      } catch (e) { console.warn(e); }
      return false;
    };
    const loaded = tryLocal();
    if (!loaded) {
      (async () => {
        try {
          const userId = localStorage.getItem("user_id");
          const token = localStorage.getItem("access_token");
          if (!userId) return;
          const res = await fetch(`http://localhost:5000/api/display/policy/${userId}`, {
            headers: { Authorization: token ? `Bearer ${token}` : undefined }
          });
          if (!res.ok) return;
          const body = await res.json();
          const policies = body.policies || [];
          const motor = policies.reverse().find(p=>p.product==="motor");
          if (motor && motor.raw_details && motor.raw_details.granular_data) {
            const gd = motor.raw_details.granular_data;
            const mapped = {
              PolicyHolderName: gd.policy_holder_name || gd.policyholder_name || "",
              PolicyHolderAddress: gd.policy_holder_address || "",
              VehRegistrationNo: gd.veh_registration_no || "",
              VehMake: gd.veh_make || "",
              VehModel: gd.veh_model || "",
              MfgYear: gd.mfg_year || "",
              Fuel: gd.fuel || "",
              IDV: gd.idv || 0,
              NCB: gd.ncb || "",
              PackageType: gd.package_type || "",
              PolicyStartDate: gd.policy_start_date || "",
              PolicyEndDate: gd.policy_end_date || "",
              PremiumAmount: gd.premiumamount || 0,
              OD_Premium: gd.od_premium || 0,
              TP_Premium: gd.tp_premium || 0,
              Insurer: gd.insurer || "",
              Coverages: ensureArray(gd.coverages)
            };
            setPolicy(mapped);
            if (mapped.PolicyHolderName) setUserFirstName(mapped.PolicyHolderName.split(" ")[0]);
          }
        } catch (e) { console.error(e); }
      })();
    }
  }, []);

  const ChatAssistant = ({ policyNumberProp }) => {
    const [resolvedPolicyNumber, setResolvedPolicyNumber] = useState(policyNumberProp || localStorage.getItem("latest_policy_number") || "");
    const storageKey = `chat_history_${resolvedPolicyNumber || "latest"}`; // use resolvedPolicyNumber, not undefined var
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [authError, setAuthError] = useState("");
    const listRef = useRef(null);

    useEffect(() => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) {}
    }, [storageKey]);

    useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [messages]);

    const persist = (next) => { try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch (e) {} };

    const ensurePolicyNumber = async () => {
      if (resolvedPolicyNumber) return resolvedPolicyNumber;
      const token = localStorage.getItem("access_token");
      const userId = localStorage.getItem("user_id");
      if (!token || !userId) return "";
      try {
        const res = await fetch(`http://localhost:5000/api/display/policy/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) return "";
        const body = await res.json();
        const policies = body.policies || [];
        if (!policies.length) return "";
        const latest = policies[policies.length - 1];
        const pn = latest.policy_number || (latest.raw_details && latest.raw_details.fetched_details && latest.raw_details.fetched_details.policy_number) || "";
        if (pn) {
          localStorage.setItem("latest_policy_number", pn);
          setResolvedPolicyNumber(pn);
        }
        return pn;
      } catch (e) { return ""; }
    };

    const sendMessage = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) { setAuthError("Please login to use the assistant."); return; }
      setAuthError("");

      const text = input.trim(); if (!text) return;
      let policyNumber = resolvedPolicyNumber || localStorage.getItem("latest_policy_number") || "";
      if (!policyNumber) {
        policyNumber = await ensurePolicyNumber();
        if (!policyNumber) { setAuthError("No associated policy found. Please upload a policy first."); return; }
      }
      const userMsg = { role: "user", text, ts: Date.now() };
      const optimistic = [...messages, userMsg];
      setMessages(optimistic); persist(optimistic); setInput(""); setLoading(true);
      try {
        const fd = new FormData(); fd.append("message", text); fd.append("policy_number", policyNumber);

        const res = await fetch("http://localhost:5000/api/llm/chatbot", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });

        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem("access_token"); localStorage.removeItem("refresh_token");
          setAuthError("Session expired. Please login again.");
          const errMsg = { role: "assistant", text: "Authentication required. Please login.", ts: Date.now() };
          const nextErr = [...optimistic, errMsg];
          setMessages(nextErr); persist(nextErr); return;
        }

        const data = await res.json();
        const replyText = (data && data.reply) ? data.reply : (data.message || "No reply from assistant");
        const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() };
        const next = [...optimistic, assistantMsg];
        setMessages(next); persist(next);
      } catch (err) {
        const errMsg = { role: "assistant", text: "Network or server error. Try again.", ts: Date.now() };
        const next = [...optimistic, errMsg];
        setMessages(next); persist(next);
      } finally { setLoading(false); }
    };

    const onKeyDown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } };
    const tokenPresent = !!localStorage.getItem("access_token");

    return (
      <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-4 flex flex-col h-full">
        <div className="flex items-center gap-2 mb-3">
          <Bot className="h-5 w-5 text-indigo-600" />
          <span className="text-gray-700 font-medium text-sm">Chat with AI Assistant</span>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto p-3 bg-gray-50 rounded mb-3 space-y-3 text-sm">
          {messages.length === 0 && <div className="text-gray-500">Ask about your motor policy — e.g. "What is IDV?"</div>}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] p-2 rounded ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                <div className="whitespace-pre-wrap text-sm">{m.text}</div>
              </div>
            </div>
          ))}
        </div>

        {authError && <div className="text-sm text-red-600 mb-2">{authError}</div>}

        <div className="flex items-center gap-2">
          <textarea value={input} onChange={(e)=>setInput(e.target.value)} onKeyDown={onKeyDown} placeholder={tokenPresent ? "Type your question... (Enter to send)" : "Login required to ask questions"} className="flex-1 resize-none p-2 border rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm" rows={2} disabled={loading || !tokenPresent} />
          <button onClick={sendMessage} disabled={loading || !tokenPresent} className="ml-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded text-sm">
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <UserLayout>
      <div className="mt-10">
        <h1 className="text-3xl font-bold text-indigo-700 mb-8">
          Hello User
        </h1>
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr_1fr] gap-6 sm:gap-8 items-stretch h-[72vh]">

          <div className="flex flex-col h-[80vh]">
            <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
              <div className="flex-1 overflow-y-auto">
                {policy ? (
                  <MotorPolicyDetailsCard policy={{
                    PolicyHolderName: policy.PolicyHolderName || "—",
                    PolicyHolderAddress: policy.PolicyHolderAddress || "—",
                    VehRegistrationNo: policy.VehRegistrationNo || "—",
                    VehMake: policy.VehMake || "—",
                    VehModel: policy.VehModel || "—",
                    MfgYear: policy.MfgYear || "—",
                    Fuel: policy.Fuel || "—",
                    IDV: Number(policy.IDV) || 0,
                    NCB: policy.NCB || "",
                    PackageType: policy.PackageType || "",
                    PolicyStartDate: policy.PolicyStartDate || "",
                    PolicyEndDate: policy.PolicyEndDate || "",
                    PremiumAmount: policy.PremiumAmount || 0,
                    OD_Premium: policy.OD_Premium || 0,
                    TP_Premium: policy.TP_Premium || 0,
                    Insurer: policy.Insurer || "",
                    Coverages: policy.Coverages || []
                  }} />
                ) : (
                  <MotorPolicyDetailsCard policy={{
                    PolicyHolderName: "Rohit Sharma",
                    PolicyHolderAddress: "23, Andheri, Mumbai",
                    PolicyHolderPincode: "560001",
                    VehRegistrationNo: "KA-05-AB-9876",
                    VehMake: "Hyundai",
                    VehModel: "Creta SX",
                    MfgYear: 2021,
                    Fuel: "Petrol",
                    IDV: 1250000,
                    NCB: "20%",
                    PackageType: "Comprehensive",
                    PolicyStartDate: "10 Mar 2024",
                    PolicyEndDate: "09 Mar 2025",
                    PremiumAmount: 17450,
                    OD_Premium: 9000,
                    TP_Premium: 8450,
                    Insurer: "Saral Bima Motor Insurance",
                    Coverages: ["Own Damage Cover","Third Party Liability","Personal Accident Cover (Driver)","Accessories Cover"]
                  }} />
                )}
                <div className="mt-6">
                  <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Claim Registration Process
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      In case of an accident or damage, inform your insurer immediately.
                      Provide your policy number, vehicle registration, and damage details.
                      Upload photos and FIR (if applicable). The surveyor will inspect the
                      vehicle, and claims are processed within 7 working days.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col h-[80vh]">
            <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Nearest Garages</h3>

              <div className="overflow-y-auto max-h-[700px] space-y-4">
                  {[
                  {
                      name: "DriveWell Auto Garage",
                      owner: "Rohit Patil",
                      email: "rohit@drivewellgarage.in",
                      city: "Andheri, Mumbai",
                      pincode: "400053",
                  },
                  {
                      name: "Metro Motors",
                      owner: "Sneha Deshmukh",
                      email: "sneha@metromotors.in",
                      city: "Andheri, Mumbai",
                      pincode: "400053",
                  },
                  {
                      name: "CarFix Hub",
                      owner: "Amit Kulkarni",
                      email: "amit@carfixhub.com",
                      city: "Andheri, Mumbai",
                      pincode: "400053",
                  },
                  {
                      name: "AutoCare Works",
                      owner: "Priya Nair",
                      email: "priya@autocareworks.in",
                      city: "Andheri, Mumbai",
                      pincode: "400053",
                  },
                  {
                      name: "SmartTune Garage",
                      owner: "Karan Mehta",
                      email: "karan@smarttune.in",
                      city: "Andheri, Mumbai",
                      pincode: "400053",
                  },
                  ].map((garage, index) => (
                  <div
                      key={index}
                      className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow"
                  >
                      <h4 className="text-lg font-semibold text-indigo-700">
                      {garage.name}
                      </h4>
                      <p className="text-sm text-gray-700">
                      <span className="font-medium">Owner:</span> {garage.owner}
                      </p>
                      <p className="text-sm text-gray-700">
                      <span className="font-medium">Email:</span> {garage.email}
                      </p>
                      <p className="text-sm text-gray-700">
                      <span className="font-medium">City:</span> {garage.city}
                      </p>
                      <p className="text-sm text-gray-700">
                      <span className="font-medium">Pincode:</span> {garage.pincode}
                      </p>
                  </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col h-[80vh]">
            <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
              <div className="flex-1 overflow-hidden">
                <ChatAssistant />
              </div>
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  );
};
