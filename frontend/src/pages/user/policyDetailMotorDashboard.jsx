// Summary: read latest_summary/local fallback and populate motor detail page fields instead of dummy constants.
import React, { useEffect, useState, useRef } from "react";
import { UserLayout } from "../../layout/UserLayout";
import { Bot, Send, ArrowUpRight, Car, ShieldCheck, HeartPulse, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { WhatWeOffer } from "../../components/WhatWeOffer";

export const PolicyDetailMotorDashboard = () => {
  const [policy, setPolicy] = useState(null);
  const [userName, setUserName] = useState("User");
  const [showEscalationModal, setShowEscalationModal] = useState(false);
  const [escalationText, setEscalationText] = useState("");
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationError, setEscalationError] = useState("");
  const [escalationSuccess, setEscalationSuccess] = useState(false);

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
      PolicyStartDate: "-",
      PolicyEndDate: "-",
      PremiumAmount: "-",
      IDV: "-",
      Insurer: "-",
      Coverages: ["-"],
      OD_Premium: "",
      TP_Premium: "",
      VehRegistrationNo: "-",
      MfgYear: "",
      VehMake: "-",
      VehModel: "-",
      Fuel: "-",
      NCB: "-",
      PackageType: "-",
      PolicyHolderName: "-"
    });
  }, []);

  // Handle escalation submission
  const submitEscalation = async () => {
    if (!escalationText.trim()) {
      setEscalationError("Please describe your issue.");
      return;
    }
    setEscalationLoading(true);
    setEscalationError("");
    try {
      const token = localStorage.getItem("access_token");
      const userId = localStorage.getItem("user_id");
      const policyNumber = localStorage.getItem("latest_policy_number") || "unknown";
      
      const res = await fetch("http://localhost:5000/api/escalations/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          user_id: userId,
          escalation_text: escalationText,
          policy_number: policyNumber
        })
      });
      
      if (!res.ok) {
        const data = await res.json();
        setEscalationError(data.error || "Failed to escalate. Please try again.");
        return;
      }
      
      setEscalationSuccess(true);
      setEscalationText("");
      setTimeout(() => {
        setShowEscalationModal(false);
        setEscalationSuccess(false);
      }, 2000);
    } catch (err) {
      console.error(err);
      setEscalationError("Network error. Please try again.");
    } finally {
      setEscalationLoading(false);
    }
  };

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
      <div className="flex flex-col h-full bg-white rounded-lg shadow-inner">
        <div className="flex items-center gap-2 px-3 py-2 border-b">
          <Bot className="h-5 w-5 text-indigo-600" />
          <div className="text-gray-700 font-medium text-sm">Chat with AI Assistant</div>
          <div className="ml-auto text-xs text-gray-400">{loading ? "Thinking..." : ""}</div>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3 text-sm bg-gray-50">
          {messages.length === 0 && <div className="text-gray-500">Ask about your motor policy — e.g. "What is IDV?"</div>}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] p-2 rounded ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                {m.role === "user" ? (
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                ) : (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown
                      components={{
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                        strong: ({node, ...props}) => <strong className="font-semibold" {...props} />,
                        em: ({node, ...props}) => <em className="italic" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc list-inside mb-2" {...props} />,
                        ol: ({node, ...props}) => <ol className="list-decimal list-inside mb-2" {...props} />,
                        li: ({node, ...props}) => <li className="mb-1" {...props} />,
                        code: ({node, inline, ...props}) => 
                          inline ? (
                            <code className="bg-gray-200 px-1 rounded text-xs" {...props} />
                          ) : (
                            <code className="block bg-gray-200 p-2 rounded mb-2 text-xs overflow-x-auto" {...props} />
                          ),
                      }}
                    >
                      {m.text}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="px-3 py-2 border-t flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tokenPresent ? "Type your question..." : "Login required"}
            className="flex-1 rounded-md border px-3 py-2 text-sm"
            disabled={!tokenPresent || loading}
          />
          <button onClick={sendMessage} disabled={!tokenPresent || loading} className="ml-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded text-sm">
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
        <div className="flex gap-3">
          <WhatWeOffer />
          <button
            onClick={() => setShowEscalationModal(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <AlertCircle className="h-5 w-5" />
            Contact Support
          </button>
        </div>
      </div>

      {/* Escalation Modal */}
      {showEscalationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 sm:w-2/3 md:w-1/2 max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Escalate to Agent</h2>
            <p className="text-sm text-gray-600 mb-6">
              Describe your issue and our support team will get back to you shortly.
            </p>
            
            <textarea
              value={escalationText}
              onChange={(e) => setEscalationText(e.target.value)}
              placeholder="Describe your issue or concern..."
              className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 mb-4 resize-none"
              rows={5}
              disabled={escalationLoading || escalationSuccess}
            />
            
            {escalationError && (
              <div className="text-red-600 text-sm mb-4 p-3 bg-red-50 rounded">
                {escalationError}
              </div>
            )}
            
            {escalationSuccess && (
              <div className="text-green-600 text-sm mb-4 p-3 bg-green-50 rounded">
                ✓ Your case has been escalated. An agent will contact you soon.
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowEscalationModal(false)}
                disabled={escalationLoading}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={submitEscalation}
                disabled={escalationLoading || !escalationText.trim()}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
              >
                {escalationLoading ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* fixed consistent grid height for balanced columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch h-[72vh]">

        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Car className="h-6 w-6 text-indigo-600" />
              Motor Policy
            </h3>
            <div className="flex-1 overflow-y-auto">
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
          </div>
        </div>

        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-indigo-600" />
              Recommended for You
            </h3>
            <div className="flex-1 overflow-y-auto">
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
          </div>
        </div>

        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            {/* ChatAssistant at top so header + history are visible */}
            <div className="flex-1 overflow-hidden">
              <ChatAssistant />
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  );
};
