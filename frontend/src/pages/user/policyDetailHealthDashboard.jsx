import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { UserLayout } from "../../layout/UserLayout";
import { Bot, Send, ArrowUpRight, HeartPulse, Car, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { WhatWeOffer } from "../../components/WhatWeOffer";

export const PolicyDetailHealthDashboard = () => {
  const { t } = useTranslation();

  const [policyDetails, setPolicyDetails] = useState(null);
  const [userName, setUserName] = useState("User");
  const [showEscalationModal, setShowEscalationModal] = useState(false);
  const [escalationText, setEscalationText] = useState("");
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationError, setEscalationError] = useState("");
  const [escalationSuccess, setEscalationSuccess] = useState(false);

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
    setPolicyDetails({
      insurer: "NA",
      policyholderName: "NA",
      policyHolderAge: "-",
      policyHolderGender: "-",
      planType: "-",
      tenure: "-",
      startDate: "-",
      endDate: "-",
      premiumAmount: "-",
      sumInsured: "-",
      coverages: ["-"],
      inclusions: ["-"],
      exclusions: ["-"],
      waitingPeriod: "-",
      healthFreebie: "-",
    });
  }, []);

  const submitEscalation = async () => {
    if (!escalationText.trim()) {
      setEscalationError(t("escalationErrorEmpty"));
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
        setEscalationError(data.error || t("escalationErrorFailed"));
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
      setEscalationError(t("escalationErrorNetwork"));
    } finally {
      setEscalationLoading(false);
    }
  };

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
      } catch (e) { }
    }, [resolvedPolicyNumber]);
    useEffect(() => {
      if (listRef.current)
        listRef.current.scrollTop = listRef.current.scrollHeight;
    }, [messages]);

    const persist = (next) => {
      const key = `chat_history_${resolvedPolicyNumber || "latest"}`;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) { }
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
      if (!token) { setAuthError(t("chatLoginRequired")); return; }
      setAuthError("");
      const text = input.trim(); if (!text) return;
      let policyNumber = resolvedPolicyNumber || localStorage.getItem("latest_policy_number") || "";
      if (!policyNumber) {
        policyNumber = await ensurePolicyNumber();
        if (!policyNumber) { setAuthError(t("chatNoPolicy")); return; }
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
          setAuthError(t("chatSessionExpired"));
          const errMsg = {
            role: "assistant",
            text: t("chatAuthRequired"),
            ts: Date.now(),
          };
          const nextErr = [...optimistic, errMsg];
          setMessages(nextErr);
          persist(nextErr);
          return;
        }

        const data = await res.json();
        const replyText =
          (data && data.reply) ? data.reply : (data.message || t("chatNoReply"));
        const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() };
        const next = [...optimistic, assistantMsg];
        setMessages(next);
        persist(next);
      } catch (err) {
        const errMsg = {
          role: "assistant",
          text: t("chatNetworkError"),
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
      <div className="flex flex-col h-full bg-white rounded-lg shadow-inner">
        <div className="flex items-center gap-2 px-3 py-2 border-b">
          <Bot className="h-5 w-5 text-indigo-600" />
          <div className="text-gray-700 font-medium text-sm">{t("chatHeader")}</div>
          <div className="ml-auto text-xs text-gray-400">{loading ? t("chatThinking") : ""}</div>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3 text-sm bg-gray-50">
          {messages.length === 0 && <div className="text-gray-500">{t("chatPlaceholder")}</div>}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] p-2 rounded ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                {m.role === "user" ? (
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                ) : (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown
                      components={{
                        p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                        strong: ({ node, ...props }) => <strong className="font-semibold" {...props} />,
                        em: ({ node, ...props }) => <em className="italic" {...props} />,
                        ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-2" {...props} />,
                        ol: ({ node, ...props }) => <ol className="list-decimal list-inside mb-2" {...props} />,
                        li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                        code: ({ node, inline, ...props }) =>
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
            placeholder={tokenPresent ? t("chatInputPlaceholder") : t("chatLoginRequired")}
            className="flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            disabled={!tokenPresent || loading}
          />
          <button onClick={sendMessage} disabled={!tokenPresent || loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded">
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <UserLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-indigo-700">{t("hello_user", { userName })}</h1>
        <div className="flex gap-3">
          <WhatWeOffer />
          <button
            onClick={() => setShowEscalationModal(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <AlertCircle className="h-5 w-5" />
            {t("contact_support")}
          </button>
        </div>
      </div>

      {showEscalationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 sm:w-2/3 md:w-1/2 max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">{t("escalationTitle")}</h2>
            <p className="text-sm text-gray-600 mb-6">{t("escalationDescription")}</p>

            <textarea
              value={escalationText}
              onChange={(e) => setEscalationText(e.target.value)}
              placeholder={t("escalationPlaceholder")}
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
                {t("escalationSuccess")}
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowEscalationModal(false)}
                disabled={escalationLoading}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
              >
                {t("cancel")}
              </button>
              <button
                onClick={submitEscalation}
                disabled={escalationLoading || !escalationText.trim()}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
              >
                {escalationLoading ? t("submitting") : t("submit")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grid: fixed consistent height so columns are equal on typical laptop screens */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch h-[80vh]">

        {/* Column 1: Policy Details */}
        <div className="flex flex-col h-[85vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">
              {t("policyDetailsTitle")}
            </h3>
            <div className="flex-1 overflow-y-auto pr-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-gray-700">
                <p><strong>{t("insurer")}:</strong> {policyDetails?.insurer}</p>
                <p><strong>{t("policyHolder")}:</strong> {policyDetails?.policyholderName}</p>
                <p><strong>{t("age")}:</strong> {policyDetails?.policyHolderAge}</p>
                <p><strong>{t("gender")}:</strong> {policyDetails?.policyHolderGender}</p>
                <p><strong>{t("planType")}:</strong> {policyDetails?.planType}</p>
                <p><strong>{t("tenure")}:</strong> {policyDetails?.tenure}</p>
                <p><strong>{t("startDate")}:</strong> {policyDetails?.startDate}</p>
                <p><strong>{t("endDate")}:</strong> {policyDetails?.endDate}</p>
                <p><strong>{t("premium")}:</strong> {policyDetails?.premiumAmount}</p>
                <p><strong>{t("sumInsured")}:</strong> {policyDetails?.sumInsured}</p>
                <p><strong>{t("waitingPeriod")}:</strong> {policyDetails?.waitingPeriod}</p>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-indigo-700 mb-2">{t("coverages")}</h4>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {(policyDetails?.coverages || []).map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-indigo-700 mb-2">{t("inclusions")}</h4>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {(policyDetails?.inclusions || []).map((inc, i) => <li key={i}>{inc}</li>)}
                </ul>
              </div>

              <div className="mt-6">
                <h4 className="text-lg font-semibold text-indigo-700 mb-2">{t("exclusions")}</h4>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {(policyDetails?.exclusions || []).map((exc, i) => <li key={i}>{exc}</li>)}
                </ul>
              </div>

              <div className="mt-6 border-t border-gray-200 pt-3">
                <p className="text-sm text-gray-700">
                  <strong>{t("healthFreebie")}:</strong> {policyDetails?.healthFreebie}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Recommendations */}
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">
              {t("recommendedPlansTitle")}
            </h3>
            <div className="flex-1 overflow-y-auto">
              <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                  <HeartPulse className="text-indigo-600 h-6 w-6" />
                  <h4 className="font-semibold text-gray-800 text-lg">{t("planSaralHealthShield")}</h4>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-3">
                  {t("planSaralHealthShieldDescription")}
                </p>
                <ul className="list-disc list-inside text-gray-600 text-sm mb-3 space-y-1">
                  {t("planSaralHealthShieldFeatures", { returnObjects: true }).map((f, i) => <li key={i}>{f}</li>)}
                </ul>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-indigo-700 font-semibold text-base">{t("planSaralHealthShieldPrice")}</span>
                  <button className="bg-indigo-600 text-white text-sm font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors">
                    {t("explorePlans")} →
                  </button>
                </div>
              </div>

              <hr className="my-6" />

              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Car className="text-indigo-600 h-6 w-6" />
                  <h4 className="font-semibold text-gray-800 text-lg">{t("planSaralDriveProtect")}</h4>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-3">{t("planSaralDriveProtectDescription")}</p>
                <ul className="list-disc list-inside text-gray-600 text-sm mb-3 space-y-1">
                  {t("planSaralDriveProtectFeatures", { returnObjects: true }).map((f, i) => <li key={i}>{f}</li>)}
                </ul>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-indigo-700 font-semibold text-base">{t("planSaralDriveProtectPrice")}</span>
                  <button className="bg-indigo-600 text-white text-sm font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors">
                    {t("explorePlans")} →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Help & Support (chat) */}
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b border-gray-200 pb-2">
              {t("helpSupportTitle")}
            </h3>
            <div className="flex-1 overflow-hidden">
              <ChatAssistant />
            </div>
          </div>
        </div>
      </div>

    </UserLayout>
  );
};