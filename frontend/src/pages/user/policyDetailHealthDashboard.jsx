import React, { useEffect, useState, useRef } from "react";
import { UserLayout } from "../../layout/UserLayout";
import { Bot, Send, ArrowUpRight, HeartPulse, Car } from "lucide-react";
import { WhatWeOffer } from "../../components/WhatWeOffer";

export const PolicyDetailHealthDashboard = () => {
  const [policyDetails, setPolicyDetails] = useState(null);
  const [userName, setUserName] = useState("User");
  const ensureArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try {
      return JSON.parse(v);
    } catch {
      return typeof v === "string"
        ? v.split(",").map((s) => s.trim())
        : [String(v)];
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("latest_summary");
      const prod = localStorage.getItem("latest_product");
      if (raw && prod === "health") {
        const s = JSON.parse(raw);
        const mapped = {
          insurer: s.insurer || "",
          policyholderName: s.policy_holder_name || s.policyholder_name || "",
          policyHolderAge: s.policy_holder_age || s.policyholder_age || "",
          policyHolderGender: s.policy_holder_gender || s.policyholder_gender || "",
          planType: s.plan_type || "",
          tenure: s.policy_tenure || "",
          startDate: s.policy_start_date || "",
          endDate: s.policy_end_date || "",
          premiumAmount: s.premiumamount || s.premium || "",
          sumInsured: s.suminsured || s.sumInsured || "",
          coverages: ensureArray(s.coverages),
          inclusions: ensureArray(s.inclusions || s.inclusion),
          exclusions: ensureArray(s.exclusions || s.exclusion),
          waitingPeriod: s.waiting_period || "",
          healthFreebie: s.health_freebie || s.freebie || "",
        };
        setPolicyDetails(mapped);
        if (mapped.policyholderName)
          setUserName(mapped.policyholderName.split(" ")[0]);
        return;
      }
    } catch (e) {
      console.warn(e);
    }
    // fallback: keep existing dummy
    setPolicyDetails({
      insurer: "XYZ areeealts Insurance Co.",
      policyholderName: "Hareesh Kannan",
      policyHolderAge: "28",
      policyHolderGender: "Male",
      planType: "Family Floater",
      tenure: "2 Years",
      startDate: "01 Nov 2023",
      endDate: "31 Oct 2025",
      premiumAmount: "₹14,500",
      sumInsured: "₹10 Lakhs",
      coverages: [
        "In-Patient Hospitalization",
        "Pre and Post Hospitalization",
        "Daycare Procedures",
        "Ambulance Cover",
        "AYUSH Treatment",
      ],
      inclusions: [
        "Cashless treatment at 9,000+ hospitals",
        "Free annual health checkup",
        "Maternity cover after 3 years",
      ],
      exclusions: [
        "Cosmetic or plastic surgery",
        "Intentional self-injury",
        "War or nuclear events",
      ],
      waitingPeriod: "24 months for pre-existing conditions",
      healthFreebie: "Free teleconsultation + ₹500 wellness cashback",
    });
  }, []);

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
      try {
        const raw = localStorage.getItem(key);
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) {}
    }, [resolvedPolicyNumber]);
    useEffect(() => {
      if (listRef.current)
        listRef.current.scrollTop = listRef.current.scrollHeight;
    }, [messages]);

    const persist = (next) => {
      const key = `chat_history_${resolvedPolicyNumber || "latest"}`;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) {}
    };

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
        const fd = new FormData();
        fd.append("message", text);
        fd.append("policy_number", policyNumber);
        const res = await fetch("http://localhost:5000/api/llm/chatbot", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });

        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          setAuthError("Session expired. Please login again.");
          const errMsg = {
            role: "assistant",
            text: "Authentication required. Please login.",
            ts: Date.now(),
          };
          const nextErr = [...optimistic, errMsg];
          setMessages(nextErr);
          persist(nextErr);
          return;
        }

        const data = await res.json();
        const replyText =
          (data && data.reply) ? data.reply : (data.message || "No reply");
        const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() };
        const next = [...optimistic, assistantMsg];
        setMessages(next);
        persist(next);
      } catch (err) {
        const errMsg = {
          role: "assistant",
          text: "Network or server error. Try again.",
          ts: Date.now(),
        };
        const next = [...optimistic, errMsg];
        setMessages(next);
        persist(next);
      } finally {
        setLoading(false);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    };
    const tokenPresent = !!localStorage.getItem("access_token");

    return (
      <div className="mt-5 bg-gray-50 rounded-lg p-3 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <Bot className="h-5 w-5 text-indigo-600" />
          <span className="text-gray-700 font-medium text-sm">
            Chat with AI Assistant
          </span>
        </div>

        <div
          ref={listRef}
          className="bg-white rounded-lg p-3 max-h-48 overflow-y-auto mb-2 space-y-2 text-sm"
        >
          {messages.length === 0 && (
            <div className="text-gray-500">
              Ask about policy details, coverages or claims.
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] p-2 rounded ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-gray-800 border border-gray-200"
                }`}
              >
                <div className="whitespace-pre-wrap text-sm">{m.text}</div>
              </div>
            </div>
          ))}
        </div>

        {authError && (
          <div className="text-sm text-red-600 mb-2">{authError}</div>
        )}

        <div className="relative">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              tokenPresent
                ? "Type your query..."
                : "Login required to ask questions"
            }
            className="w-full rounded-lg border-gray-300 py-1.5 px-3 pr-8 text-sm focus:ring-indigo-500 focus:border-indigo-500"
            disabled={!tokenPresent}
          />
          <button
            onClick={sendMessage}
            className="absolute inset-y-0 right-0 flex items-center pr-2 text-gray-400 hover:text-indigo-600"
            disabled={!tokenPresent}
          >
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="flex flex-col gap-4 sm:gap-6">
          <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-8">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">
              Policy Details
            </h3>

            {/* Scrollable content block: keeps card size bounded, scroll inside */}
            <div className="overflow-y-auto max-h-[60vh] pr-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-gray-700">
                <p>
                  <strong>Insurer:</strong> {policyDetails?.insurer}
                </p>
                <p>
                  <strong>Policy Holder:</strong> {policyDetails?.policyholderName}
                </p>
                <p>
                  <strong>Age:</strong> {policyDetails?.policyHolderAge}
                </p>
                <p>
                  <strong>Gender:</strong> {policyDetails?.policyHolderGender}
                </p>
                <p>
                  <strong>Plan Type:</strong> {policyDetails?.planType}
                </p>
                <p>
                  <strong>Tenure:</strong> {policyDetails?.tenure}
                </p>
                <p>
                  <strong>Start Date:</strong> {policyDetails?.startDate}
                </p>
                <p>
                  <strong>End Date:</strong> {policyDetails?.endDate}
                </p>
                <p>
                  <strong>Premium:</strong> {policyDetails?.premiumAmount}
                </p>
                <p>
                  <strong>Sum Insured:</strong> {policyDetails?.sumInsured}
                </p>
                <p>
                  <strong>Waiting Period:</strong> {policyDetails?.waitingPeriod}
                </p>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-indigo-700 mb-2">
                  Coverages
                </h4>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {(policyDetails?.coverages || []).map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-indigo-700 mb-2">
                  Inclusions
                </h4>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {(policyDetails?.inclusions || []).map((inc, i) => (
                    <li key={i}>{inc}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-indigo-700 mb-2">
                  Exclusions
                </h4>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {(policyDetails?.exclusions || []).map((exc, i) => (
                    <li key={i}>{exc}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-gray-200 pt-3">
                <p className="text-sm text-gray-700">
                  <strong>Health Freebie:</strong> {policyDetails?.healthFreebie}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-8 flex flex-col justify-start">
          <h3 className="text-2xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">
            Recommended Plans for You — by Saral Bima
          </h3>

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

          <hr className="my-6" />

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
        </div>

        <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">
              Help & Support
            </h3>

            <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600 mb-4 h-40 overflow-y-auto">
              <p className="mb-2"> Hi there! How can I help you today?</p>
            </div>
          </div>

          <div className="mt-5 bg-gray-50 rounded-lg p-3 mb-3">
            <ChatAssistant />
          </div>
        </div>
      </div>
    </UserLayout>
  );
};
