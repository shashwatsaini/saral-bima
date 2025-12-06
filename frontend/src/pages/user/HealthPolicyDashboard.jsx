import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { UserLayout } from '../../layout/UserLayout';
import { Building2, Send, Bot, AlertCircle } from 'lucide-react';
import ReactMarkdown from "react-markdown";
import { HealthPolicyDetailsCard } from '../../components/HealthPolicyDetailsCard';

export const HealthPolicyDashboard = () => {
  const { t } = useTranslation();
  const [policy, setPolicy] = useState(null);
  const [userName, setUserName] = useState("User");
  const [showEscalationModal, setShowEscalationModal] = useState(false);
  const [escalationText, setEscalationText] = useState("");
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationError, setEscalationError] = useState("");
  const [escalationSuccess, setEscalationSuccess] = useState(false);
  const [nearestHospitals, setNearestHospitals] = useState([]);
  const [hospitalsLoading, setHospitalsLoading] = useState(false);
  const [hospitalsError, setHospitalsError] = useState("");

  const ensureArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try { return JSON.parse(v); } catch { return typeof v === "string" ? v.split(",").map(s => s.trim()) : [String(v)]; }
  };

  useEffect(() => {
    (async () => {
      const mapToPolicy = (s) => ({
        holderName: s.policy_holder_name || s.policyholder_name || s.policy_holder || s.holderName || "",
        holderAge: s.policy_holder_age || s.policyholder_age || s.holderAge || "",
        holderGender: s.policy_holder_gender || s.policyholder_gender || s.holderGender || "",
        planType: s.plan_type || s.package_type || s.policy_tenure || "",
        insurer: s.insurer || s.policy_insurer || "",
        startDate: s.policy_start_date || s.startDate || "",
        endDate: s.policy_end_date || s.endDate || "",
        tenure: s.policy_tenure || s.tenure || "",
        premium: s.premiumamount || s.premium || 0,
        sumInsured: s.suminsured || s.sumInsured || 0,
        waitingPeriod: s.waiting_period || s.waitingPeriod || "",
        coverages: ensureArray(s.coverages),
        inclusions: ensureArray(s.inclusions || s.inclusion),
        exclusions: ensureArray(s.exclusions || s.exclusion),
        freebie: s.health_freebie || s.freebie || ""
      });

      try {
        const raw = localStorage.getItem("latest_summary");
        const prod = localStorage.getItem("latest_product");
        if (raw && prod === "health") {
          try {
            const s = JSON.parse(raw);
            const mapped = mapToPolicy(s);
            setPolicy(mapped);
            if (mapped.holderName) setUserName(mapped.holderName.split(" ")[0]);
            return;
          } catch (e) {
            console.warn("Could not parse latest_summary from localStorage", e);
          }
        }
      } catch (e) {
        console.warn(e);
      }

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
        const health = policies.reverse().find(p => p.product === "health");
        if (health && health.raw_details && health.raw_details.granular_data) {
          const gd = health.raw_details.granular_data;
          const mapped = mapToPolicy(gd);
          setPolicy(mapped);
          if (mapped.holderName) setUserName(mapped.holderName.split(" ")[0]);
        }
      } catch (e) {
        console.error("Error fetching policy from backend:", e);
      }
    })();
  }, []);

  const submitEscalation = async () => {
    if (!escalationText.trim()) {
      setEscalationError(t('please_describe_issue'));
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
        setEscalationError(data.error || t('failed_escalation'));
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
      setEscalationError(t('network_error'));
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
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) { }
    }, [resolvedPolicyNumber]);

    useEffect(() => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    }, [messages]);

    const persist = (next) => {
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch (e) { }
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
        const pn = latest.policy_number || (latest.raw_details?.fetched_details?.policy_number) || "";
        if (pn) {
          localStorage.setItem("latest_policy_number", pn);
          setResolvedPolicyNumber(pn);
        }
        return pn;
      } catch (e) {
        return "";
      }
    };

    const sendMessage = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) { setAuthError(t('login_required')); return; }
      setAuthError("");

      const text = input.trim();
      if (!text) return;
      let policyNumber = resolvedPolicyNumber || localStorage.getItem("latest_policy_number") || "";
      if (!policyNumber) {
        policyNumber = await ensurePolicyNumber();
        if (!policyNumber) {
          setAuthError(t('no_policy_found'));
          return;
        }
      }

      const userMsg = { role: "user", text, ts: Date.now() };
      const optimistic = [...messages, userMsg];
      setMessages(optimistic);
      persist(optimistic);
      setInput("");
      setLoading(true);

      try {
        const fd = new FormData();
        fd.append("message", text);
        fd.append("policy_number", policyNumber);
        const res = await fetch("http://localhost:5000/api/llm/chatbot", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });

        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          setAuthError(t('session_expired'));
          const errMsg = { role: "assistant", text: t('auth_required'), ts: Date.now() };
          const nextErr = [...optimistic, errMsg];
          setMessages(nextErr);
          persist(nextErr);
          return;
        }

        const data = await res.json();
        const replyText = data?.reply || data?.message || t('no_reply');
        const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() };
        const next = [...optimistic, assistantMsg];
        setMessages(next);
        persist(next);
      } catch {
        const errMsg = { role: "assistant", text: t('network_error'), ts: Date.now() };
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
      <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-4 flex flex-col h-[380px]">
        <div className="flex items-center gap-2 mb-3">
          <Bot className="h-5 w-5 text-indigo-600" />
          <span className="text-gray-700 font-medium text-sm">{t('chat_with_ai')}</span>
          <span className="ml-auto text-xs text-gray-400">{loading ? t('thinking') : ""}</span>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto p-3 bg-gray-50 rounded mb-3 space-y-3 text-sm">
          {messages.length === 0 && <div className="text-gray-500">{t('assistant_placeholder')}</div>}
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
            placeholder={tokenPresent ? t('type_question') : t('login_required')}
            className="flex-1 resize-none p-2 border rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
            rows={2}
            disabled={loading || !tokenPresent}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !tokenPresent}
            className="ml-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded text-sm"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <UserLayout>
      <div className="mt-10 flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-indigo-700">{t('hello_user', { name: userName })}</h1>
        <button onClick={() => setShowEscalationModal(true)} className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors">
          <AlertCircle className="h-5 w-5" />
          {t('contact_support')}
        </button>
      </div>

      {showEscalationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 sm:w-2/3 md:w-1/2 max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">{t('escalate_to_agent')}</h2>
            <p className="text-sm text-gray-600 mb-6">{t('escalation_description')}</p>
            <textarea value={escalationText} onChange={(e) => setEscalationText(e.target.value)} placeholder={t('describe_issue')} className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 mb-4 resize-none" rows={5} disabled={escalationLoading || escalationSuccess} />
            {escalationError && <div className="text-red-600 text-sm mb-4 p-3 bg-red-50 rounded">{escalationError}</div>}
            {escalationSuccess && <div className="text-green-600 text-sm mb-4 p-3 bg-green-50 rounded">{t('escalation_success')}</div>}
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowEscalationModal(false)} disabled={escalationLoading} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50">{t('cancel')}</button>
              <button onClick={submitEscalation} disabled={escalationLoading || !escalationText.trim()} className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50">{escalationLoading ? t('submitting') : t('submit')}</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-8 items-stretch h-[72vh]">

        {/* Policy Section */}
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            {policy ? (
              <HealthPolicyDetailsCard policy={{
                holderName: policy.holderName || "—",
                holderAge: policy.holderAge || "—",
                holderGender: policy.holderGender || "—",
                planType: policy.planType || "—",
                insurer: policy.insurer || "—",
                startDate: policy.startDate || "—",
                endDate: policy.endDate || "—",
                tenure: policy.tenure || "—",
                premium: Number(policy.premium) || 0,
                sumInsured: Number(policy.sumInsured) || 0,
                waitingPeriod: policy.waitingPeriod || "—",
                coverages: policy.coverages || [],
                inclusions: policy.inclusions || [],
                exclusions: policy.exclusions || [],
                freebie: policy.freebie || ""
              }} />
            ) : (
              <HealthPolicyDetailsCard policy={{
                holderName: "-",
                holderAge: "-",
                holderGender: "-",
                planType: "-",
                insurer: "-",
                startDate: "-",
                endDate: "-",
                tenure: "-",
                premium: "-",
                sumInsured: "-",
                waitingPeriod: "-",
                coverages: ["-"],
                inclusions: ["-"],
                exclusions: ["-"],
                freebie: "-"
              }} />
            )}
          </div>

          <div className="mt-6 bg-white shadow-xl rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">Health Claim Registration Procedure</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Cashless Health Claims Process:
                1.	Intimate: Inform Tata AIG (app/portal/call 022-64898282) within 24 hrs (emergency) or 48 hrs (planned).
                2.	Hospitalization: Present your Health Card/Policy & fill the cashless form at the hospital.
                3.	Pre-authorization: Hospital sends details to TPA/Insurer; they issue an authorization letter.
                4.	Discharge: Submit all final reports/bills to the hospital.
                5.	Settlement: Tata AIG settles directly with the hospital

              Reimbursement Health Claims Process:
                1.	Verify Bills: Check all medical bills for accuracy before signing.
                2.	Collect Documents: Gather: Claim form, Policy/Card, Doctor's certificate, Hospital discharge card, Original Bills & Receipts, Pharmacy bills, Investigation reports, FIR/MLC (if accident), NEFT details, CKYC form (if more than 1L).
                3.	Submit: Upload to the Tata AIG portal/app or send documents (within specified timelines, often 30 days post-discharge).
                4.	Follow-up: Track status online or via customer support

            </p>
          </div>
        </div>

        {/* Nearest Hospitals */}
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">{t('nearest_hospitals')}</h3>
            <div className="overflow-y-auto max-h-[500px] space-y-4">
              {[
                { name: "Apollo Hospital", email: "apollo@example.com", city: "Delhi", pincode: "110001", state: "Delhi" },
                { name: "Fortis Hospital", email: "fortis@example.com", city: "Mumbai", pincode: "400001", state: "Maharashtra" },
                { name: "Max Healthcare", email: "max@example.com", city: "Bangalore", pincode: "560001", state: "Karnataka" }
              ].map((h, i) => (
                <div key={i} className="p-4 bg-white rounded shadow-sm border border-gray-100">
                  <div className="font-semibold text-gray-800">{h.name}</div>
                  <div className="text-sm text-gray-600">{t('email')}: {h.email}</div>
                  <div className="text-sm text-gray-600">{t('city')}: {h.city}</div>
                  <div className="text-sm text-gray-600">{t('pincode')}: {h.pincode}</div>
                  <div className="text-sm text-gray-600">{t('state')}: {h.state}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Assistant */}
        <ChatAssistant />
      </div>
    </UserLayout>
  );
};
