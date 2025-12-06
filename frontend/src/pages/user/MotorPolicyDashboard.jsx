import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { UserLayout } from '../../layout/UserLayout';
import { CarFront, Car, Building2, Send, Bot, ShieldCheck, HeartPulse, AlertCircle } from 'lucide-react';
import ReactMarkdown from "react-markdown";
import { MotorPolicyDetailsCard } from '../../components/MotorPolicyDetailsCard';

export const MotorPolicyDashboard = () => {
  const { t } = useTranslation();
  const [policy, setPolicy] = useState(null);
  const [userFirstName, setUserFirstName] = useState("User");
  const [nearestGarages, setNearestGarages] = useState([]);
  const [garagesLoading, setGaragesLoading] = useState(false);
  const [garagesError, setGaragesError] = useState("");
  const [showEscalationModal, setShowEscalationModal] = useState(false);
  const [escalationText, setEscalationText] = useState("");
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationError, setEscalationError] = useState("");
  const [escalationSuccess, setEscalationSuccess] = useState(false);

  const ensureArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try { return JSON.parse(v); } catch { return typeof v === "string" ? v.split(",").map(s => s.trim()) : [String(v)]; }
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
          const motor = policies.reverse().find(p => p.product === "motor");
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

  const submitEscalation = async () => {
    if (!escalationText.trim()) {
      setEscalationError(t("please_describe_issue"));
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
        setEscalationError(data.error || t("failed_escalation"));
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
      setEscalationError(t("network_error"));
    } finally {
      setEscalationLoading(false);
    }
  };

  const ChatAssistant = ({ policyNumberProp }) => {
    const { t } = useTranslation();
    const [resolvedPolicyNumber, setResolvedPolicyNumber] = useState(policyNumberProp || localStorage.getItem("latest_policy_number") || "");
    const storageKey = `chat_history_${resolvedPolicyNumber || "latest"}`;
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [authError, setAuthError] = useState("");
    const listRef = useRef(null);

    useEffect(() => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) { }
    }, [storageKey]);

    useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [messages]);

    const persist = (next) => { try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch (e) { } };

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
      if (!token) { setAuthError(t("login_required")); return; }
      setAuthError("");
      const text = input.trim(); if (!text) return;
      let policyNumber = resolvedPolicyNumber || localStorage.getItem("latest_policy_number") || "";
      if (!policyNumber) {
        policyNumber = await ensurePolicyNumber();
        if (!policyNumber) { setAuthError(t("no_policy_found")); return; }
      }
      const userMsg = { role: "user", text, ts: Date.now() };
      const optimistic = [...messages, userMsg];
      setMessages(optimistic); persist(optimistic); setInput(""); setLoading(true);
      try {
        const fd = new FormData(); fd.append("message", text); fd.append("policy_number", policyNumber);
        const res = await fetch("http://localhost:5000/api/llm/chatbot", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem("access_token"); localStorage.removeItem("refresh_token");
          setAuthError(t("session_expired"));
          const errMsg = { role: "assistant", text: t("auth_required"), ts: Date.now() };
          const nextErr = [...optimistic, errMsg];
          setMessages(nextErr); persist(nextErr); return;
        }
        const data = await res.json();
        const replyText = (data && data.reply) ? data.reply : (data.message || t("no_reply"));
        const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() };
        const next = [...optimistic, assistantMsg];
        setMessages(next); persist(next);
      } catch (err) {
        const errMsg = { role: "assistant", text: t("network_error"), ts: Date.now() };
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
          <span className="text-gray-700 font-medium text-sm">{t("chat_with_ai")}</span>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto p-3 bg-gray-50 rounded mb-3 space-y-3 text-sm">
          {messages.length === 0 && <div className="text-gray-500">{t("assistant_placeholder")}</div>}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] p-2 rounded ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                {m.role === "user" ? (
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                ) : (
                  <div className="prose prose-sm max-w-none text-sm">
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

        {authError && <div className="text-sm text-red-600 mb-2">{authError}</div>}

        <div className="flex items-center gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tokenPresent ? t("type_question") : t("login_required")}
            className="flex-1 resize-none p-2 border rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
            rows={2}
            disabled={loading || !tokenPresent}
          />
          <button onClick={sendMessage} disabled={loading || !tokenPresent} className="ml-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded text-sm">
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  // resolve policy number helper (reuse pattern)
  const ensurePolicyNumberForGarages = async () => {
    const localPn = localStorage.getItem("latest_policy_number");
    if (localPn) return localPn;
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
      if (pn) localStorage.setItem("latest_policy_number", pn);
      return pn;
    } catch (e) { return ""; }
  };

  // fetch nearest garages
  useEffect(() => {
    let mounted = true;
    (async () => {
      setGaragesLoading(true);
      setGaragesError("");
      try {
        const pn = await ensurePolicyNumberForGarages();
        if (!pn) {
          setGaragesError("No policy number available");
          return;
        }
        const token = localStorage.getItem("access_token");
        const res = await fetch(`http://localhost:5000/api/display/garages/nearest/${encodeURIComponent(pn)}`, {
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
        });
        if (!mounted) return;
        if (!res.ok) {
          const err = await res.json().catch(()=>({error: res.statusText}));
          setGaragesError(err.error || err.message || "Failed to load garages");
          return;
        }
        const data = await res.json();
        setNearestGarages(Array.isArray(data.nearest_garages) ? data.nearest_garages : (data.nearest_garages || []));
      } catch (e) {
        if (mounted) setGaragesError("Network error");
      } finally {
        if (mounted) setGaragesLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <UserLayout>
      <div className="mt-10 flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-indigo-700">
          {t("hello_user", { name: userFirstName })}
        </h1>
        <button
          onClick={() => setShowEscalationModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <AlertCircle className="h-5 w-5" />
          {t("contact_support")}
        </button>
      </div>

      {/* Escalation Modal */}
      {showEscalationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 sm:w-2/3 md:w-1/2 max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">{t("escalate_to_agent")}</h2>
            <p className="text-sm text-gray-600 mb-6">{t("escalation_description")}</p>

            <textarea
              value={escalationText}
              onChange={(e) => setEscalationText(e.target.value)}
              placeholder={t("describe_issue")}
              className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 mb-4 resize-none"
              rows={5}
              disabled={escalationLoading || escalationSuccess}
            />

            {escalationError && <div className="text-red-600 text-sm mb-4 p-3 bg-red-50 rounded">{escalationError}</div>}
            {escalationSuccess && <div className="text-green-600 text-sm mb-4 p-3 bg-green-50 rounded">{t("escalation_success")}</div>}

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

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr_1fr] gap-6 sm:gap-8 items-stretch h-[72vh]">
        {/* Policy Card + Claim Info */}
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
                  PolicyHolderName: "-",
                  PolicyHolderAddress: "-",
                  PolicyHolderPincode: "-",
                  VehRegistrationNo: "-",
                  VehMake: "-",
                  VehModel: "-",
                  MfgYear: "-",
                  Fuel: "-",
                  IDV: "-",
                  NCB: "-",
                  PackageType: "-",
                  PolicyStartDate: "-",
                  PolicyEndDate: "-",
                  PremiumAmount: "-",
                  OD_Premium: "-",
                  TP_Premium: "-",
                  Insurer: "-",
                  Coverages: ["-"]
                }} />
              )}
              <div className="mt-6">
                <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6">
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    Motor Claim Registration Process
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    1.	Notify the Insurer: Contact your insurance provider and provide details about the accident.

                    2.	Lodge an FIR  (If Third party claim): Essential for third-party damages or severe accidents.

                    3.	Collect Evidence: Photographs and witness statements strengthen your claim.

                    4.	Fill Out the Claim Form: Ensure accuracy in all details.

                    5.	Submit the documents: Provide a copy of the insurance policy, FIR (if applicable), driving licence, Registration Certificate (RC), and completed claim form. For reimbursement claims, submit original repair bills.

                    6.	Vehicle Survey: The insurer's surveyor will assess the extent of the damage.

                    7.	Repair Process: Choose between a cashless claim at a network garage or reimbursement at any garage.

                    8.	Settlement: The insurer either settles directly with the garage or reimburses you upon bill submission.

                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Nearest Garages */}
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">{t("nearest_garages")}</h3>
            <div className="overflow-y-auto max-h-[700px] space-y-4">
              {garagesLoading ? (
                <div className="text-sm text-gray-500">Loading garages...</div>
              ) : garagesError ? (
                <div className="text-sm text-red-600">{garagesError}</div>
              ) : nearestGarages.length === 0 ? (
                <div className="text-sm text-gray-500">No nearby garages found.</div>
              ) : (
                nearestGarages.map((g, idx) => (
                  <div key={idx} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                    <h4 className="text-lg font-semibold text-indigo-700">{g.name || g.garage_name || `Garage ${idx+1}`}</h4>
                    <p className="text-sm text-gray-700"><span className="font-medium">Owner:</span> {g.owner || g.garage_owner || "-"}</p>
                    <p className="text-sm text-gray-700"><span className="font-medium">Email:</span> {g.email || g.garage_owner_mail || "-"}</p>
                    <p className="text-sm text-gray-700"><span className="font-medium">City:</span> {g.city || g.garage_city || "-"}</p>
                    <p className="text-sm text-gray-700"><span className="font-medium">Pincode:</span> {g.pincode || g.garage_pincode || "-"}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Chat */}
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <div className="flex-1 overflow-hidden">
              <ChatAssistant />
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  );
};
