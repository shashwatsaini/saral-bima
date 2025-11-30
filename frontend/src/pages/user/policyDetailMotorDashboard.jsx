// Summary: read latest_summary/local fallback and populate motor detail page fields instead of dummy constants.
import React, { useEffect, useState, useRef } from "react";
import { UserLayout } from "../../layout/UserLayout";
import { Bot, Send, ArrowUpRight, Car, ShieldCheck, HeartPulse } from "lucide-react";
import { WhatWeOffer } from "../../components/WhatWeOffer";

export const PolicyDetailMotorDashboard = () => {
  const [policy, setPolicy] = useState(null);
  const [userName, setUserName] = useState("User");
  const ensureArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try { return JSON.parse(v); } catch { return typeof v === "string" ? v.split(",").map(s=>s.trim()) : [String(v)]; }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("latest_summary");
      const prod = localStorage.getItem("latest_product");
      if (raw && prod === "motor") {
        const s = JSON.parse(raw);
        const mapped = {
          PolicyStartDate: s.policy_start_date || "",
          PolicyEndDate: s.policy_end_date || "",
          PremiumAmount: s.premiumamount || s.premium || "",
          IDV: s.idv || "",
          Insurer: s.insurer || "",
          Coverages: ensureArray(s.coverages),
          OD_Premium: s.od_premium || 0,
          TP_Premium: s.tp_premium || 0,
          VehRegistrationNo: s.veh_registration_no || "",
          MfgYear: s.mfg_year || "",
          VehMake: s.veh_make || "",
          VehModel: s.veh_model || "",
          Fuel: s.fuel || "",
          NCB: s.ncb || "",
          PackageType: s.package_type || "",
          PolicyHolderName: s.policy_holder_name || s.policyholder_name || ""
        };
        setPolicy(mapped);
        if (mapped.PolicyHolderName) setUserName(mapped.PolicyHolderName.split(" ")[0]);
        return;
      }
    } catch (e) { console.warn(e); }
    // fallback: use existing dummy
    setPolicy({
      PolicyStartDate: "01 Jan 2025",
      PolicyEndDate: "31 Dec 2025",
      PremiumAmount: "₹8,450",
      IDV: "₹5,00,000",
      Insurer: "ABC Motors Insurance",
      Coverages: ["Own Damage Cover", "Third Party Liability", "Personal Accident Cover (Driver)", "Accessories Cover"],
      OD_Premium: 5000,
      TP_Premium: 3450,
      VehRegistrationNo: "KL-07-BN-2234",
      MfgYear: 2022,
      VehMake: "Hyundai",
      VehModel: "i20 Asta",
      Fuel: "Petrol",
      NCB: "25%",
      PackageType: "Comprehensive",
      PolicyHolderName: "John Mathew"
    });
  }, []);

  // replace ChatAssistant function with updated implementation
    const ChatAssistant = ({ policyNumberProp }) => {
      const [resolvedPolicyNumber, setResolvedPolicyNumber] = useState(policyNumberProp || localStorage.getItem("latest_policy_number") || "");
      const storageKey = `chat_history_${resolvedPolicyNumber || "latest"}`;
     const [messages, setMessages] = useState([]);
     const [input, setInput] = useState("");
     const [loading, setLoading] = useState(false);
     const [authError, setAuthError] = useState("");
     const listRef = useRef(null);

     useEffect(() => {
      const key = `chat_history_${resolvedPolicyNumber || "latest"}`;
      try { const raw = localStorage.getItem(key); if (raw) setMessages(JSON.parse(raw)); } catch (e) {}
    }, [resolvedPolicyNumber]);
     useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [messages]);

     const persist = (next) => { const key = `chat_history_${resolvedPolicyNumber || "latest"}`; try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) {} };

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
        if (pn) { localStorage.setItem("latest_policy_number", pn); setResolvedPolicyNumber(pn); }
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
            const nextErr = [...optimistic, errMsg]; setMessages(nextErr); persist(nextErr); return;
          }

          const data = await res.json(); const replyText = (data && data.reply) ? data.reply : (data.message || "No reply");
          const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() }; const next = [...optimistic, assistantMsg];
          setMessages(next); persist(next);
        } catch (err) {
          const errMsg = { role: "assistant", text: "Network or server error. Try again.", ts: Date.now() }; const next = [...optimistic, errMsg];
          setMessages(next); persist(next);
        } finally { setLoading(false); }
      };

      const onKeyDown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } };
      const tokenPresent = !!localStorage.getItem("access_token");

      return (
        <div className="mt-5 bg-gray-50 rounded-lg p-3 mb-3">
          <div className="flex items-center gap-2 mb-2">
            <Bot className="h-5 w-5 text-indigo-600" />
            <span className="text-gray-700 font-medium text-sm">Chat with AI Assistant</span>
          </div>

          <div ref={listRef} className="bg-white rounded-lg p-3 max-h-48 overflow-y-auto mb-2 space-y-2 text-sm">
            {messages.length === 0 && <div className="text-gray-500">Ask about your motor policy — e.g. "What is my IDV?"</div>}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] p-2 rounded ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                </div>
              </div>
            ))}
          </div>

          {authError && <div className="text-sm text-red-600 mb-2">{authError}</div>}

          <div className="relative">
            <input value={input} onChange={(e)=>setInput(e.target.value)} onKeyDown={onKeyDown} placeholder={tokenPresent ? "Type your query..." : "Login required to ask questions"} className="w-full rounded-lg border-gray-300 py-1.5 px-3 pr-8 text-sm focus:ring-indigo-500 focus:border-indigo-500" disabled={!tokenPresent} />
            <button onClick={sendMessage} className="absolute inset-y-0 right-0 flex items-center pr-2 text-gray-400 hover:text-indigo-600" disabled={!tokenPresent}>
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      );
    };

  return (
    <UserLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-indigo-700">Hello {userName}</h1>
        <WhatWeOffer />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="flex flex-col gap-6 sm:gap-8">
          <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Car className="h-6 w-6 text-indigo-600" />
              Motor Policy
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-4">
              <p><strong>Policy Start Date:</strong> {policy?.PolicyStartDate}</p>
              <p><strong>Policy End Date:</strong> {policy?.PolicyEndDate}</p>
              <p><strong>Premium Amount:</strong> {policy?.PremiumAmount}</p>
              <p><strong>IDV:</strong> {policy?.IDV}</p>
              <p><strong>Insurer:</strong> {policy?.Insurer}</p>
              <p><strong>Coverages:</strong> {(policy?.Coverages || []).join(", ")}</p>
              <p><strong>OD Premium:</strong> {policy?.OD_Premium}</p>
              <p><strong>TP Premium:</strong> {policy?.TP_Premium}</p>
              <p><strong>Vehicle Reg No:</strong> {policy?.VehRegistrationNo}</p>
              <p><strong>Mfg Year:</strong> {policy?.MfgYear}</p>
              <p><strong>Vehicle Make:</strong> {policy?.VehMake}</p>
              <p><strong>Vehicle Model:</strong> {policy?.VehModel}</p>
              <p><strong>Fuel Type:</strong> {policy?.Fuel}</p>
              <p><strong>NCB:</strong> {policy?.NCB}</p>
              <p><strong>Package Type:</strong> {policy?.PackageType}</p>
              <p><strong>Policy Holder Name:</strong> {policy?.PolicyHolderName}</p>
            </div>

            <h4 className="text-md font-semibold text-gray-700 mt-4">Inclusions</h4>
            <ul className="list-disc list-inside text-gray-600 text-sm mb-3">
              <li>Own Damage (OD) coverage for accidents</li>
              <li>Third Party liability cover</li>
              <li>Personal accident cover for owner-driver</li>
            </ul>

            <h4 className="text-md font-semibold text-gray-700">Exclusions</h4>
            <ul className="list-disc list-inside text-gray-600 text-sm">
              <li>Driving without valid license</li>
              <li>Mechanical/electrical breakdowns</li>
              <li>Consequential losses or wear & tear</li>
            </ul>
          </div>

          <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Pros of Current Motor Policy
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed mb-4">
              XYZ Insurer offers roadside assistance and zero-depreciation cover in base plan.
              However, premium is slightly higher and claim turnaround time is longer compared to Saral Bima.
            </p>
            <p className="text-gray-500 text-xs italic">
              What are you missing out on? Ride smarter with Saral Bima Motor Protect Plan —
              where coverage meets affordability.
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl shadow-purple-100 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-indigo-600" />
              Recommended for You
            </h3>

            <div className="space-y-6">

              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Car className="text-indigo-600 h-6 w-6" />
                  <h4 className="font-semibold text-gray-800 text-lg">
                    Saral Drive Protect - Motor Insurance
                  </h4>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-3">
                  Drive worry-free with zero-depreciation protection, roadside
                  assistance, and 100% cashless repairs at our partner garages.
                  Renew instantly and earn loyalty points for safe driving.
                </p>
                <ul className="list-disc list-inside text-gray-600 text-sm mb-3 space-y-1">
                  <li>Instant claim settlement within 24 hours</li>
                  <li>Coverage for natural & man-made disasters</li>
                  <li>24x7 breakdown assistance anywhere in India</li>
                  <li>Up to 20% renewal discounts for claim-free years</li>
                </ul>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-indigo-700 font-semibold text-base">
                    Starting at ₹299/month
                  </span>
                  <button className="bg-indigo-600 text-white text-sm font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors">
                    Explore Plans →
                  </button>
                </div>
              </div>

              <hr className="my-6" />

              <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                  <HeartPulse className="text-indigo-600 h-6 w-6" />
                  <h4 className="font-semibold text-gray-800 text-lg">
                    Saral Health Shield — Comprehensive Care
                  </h4>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-3">
                  Protect yourself and your loved ones with all-around coverage
                  up to <strong>₹25 Lakhs</strong>. Get free annual check-ups,
                  wellness rewards, and cashless hospitalization in
                  <strong> 12,000+ network hospitals</strong> across India.
                </p>
                <ul className="list-disc list-inside text-gray-600 text-sm mb-3 space-y-1">
                  <li>Zero waiting for accidental claims</li>
                  <li>Coverage for pre-existing diseases after 12 months</li>
                  <li>AYUSH and daycare procedures included</li>
                  <li>Tax savings under Section 80D</li>
                </ul>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-indigo-700 font-semibold text-base">
                    Starting at ₹499/month
                  </span>
                  <button className="bg-indigo-600 text-white text-sm font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors">
                    Explore Plans →
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4 mt-6">
            <p className="text-gray-500 text-sm">
              Need expert advice? Our support team will guide you through best add-ons and renewals tailored to your vehicle.
            </p>
          </div>
        </div>

        <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex-1 flex flex-col">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Help & Support</h3>
            <div className="flex-1 flex flex-col justify-end">
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Bot className="h-5 w-5 text-indigo-600" />
                  <span className="text-gray-700 font-medium">Chat with AI Assistant</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Type your query..."
                    className="w-full rounded-lg border-gray-300 py-2 px-4 pr-10 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  <button className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-indigo-600">
                    <Send className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </UserLayout>
  );
};
