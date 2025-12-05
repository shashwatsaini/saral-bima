import React, { useEffect, useState, useRef } from 'react';
import { UserLayout } from '../../layout/UserLayout';
import { Building2, Send, Bot, AlertCircle } from 'lucide-react';
import ReactMarkdown from "react-markdown";
import { HealthPolicyDetailsCard } from '../../components/HealthPolicyDetailsCard';
 
export const HealthPolicyDashboard = () => {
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
    // Single useEffect: try local summary first, otherwise fetch user's latest health policy
    (async () => {
      // helper to map different summary shapes into the "policy" used by this dashboard
      const mapToPolicy = (s) => {
        return {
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
        };
      };
 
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
 
      // fallback: load from backend display endpoint for current user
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
 
  // ChatAssistant: simple ChatGPT-like interface that uses backend /api/llm/chatbot
  const ChatAssistant = ({ policyNumberProp }) => {
    // resolve policy number: use provided prop -> localStorage -> backend fallback
    const [resolvedPolicyNumber, setResolvedPolicyNumber] = useState(policyNumberProp || localStorage.getItem("latest_policy_number") || "");
    const storageKey = `chat_history_${resolvedPolicyNumber || "latest"}`;
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [authError, setAuthError] = useState("");
    const listRef = useRef(null);
 
    // persist/load by the resolved policy number (update storageKey when resolved)
    useEffect(() => {
      const key = storageKey; // use computed key
      try {
        const raw = localStorage.getItem(key);
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) {}
    }, [resolvedPolicyNumber]);
 
    useEffect(() => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    }, [messages]);
 
    const persist = (next) => {
      const key = storageKey;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) {}
    };
 
    // attempt to resolve policy number from backend if not present locally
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
      } catch (e) {
        return "";
      }
    };
 
    const sendMessage = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) { setAuthError("Please login to use the assistant."); return; }
      setAuthError("");
 
      const text = input.trim();
      if (!text) return;
      // ensure we have a policy number the backend can find
      let policyNumber = resolvedPolicyNumber || localStorage.getItem("latest_policy_number") || "";
      if (!policyNumber) {
        policyNumber = await ensurePolicyNumber();
        if (!policyNumber) {
          setAuthError("No associated policy found. Please upload a policy first.");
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
          // auth issue: clear tokens and inform user
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          setAuthError("Session expired. Please login again.");
          const errMsg = { role: "assistant", text: "Authentication required. Please login.", ts: Date.now() };
          const nextErr = [...optimistic, errMsg];
          setMessages(nextErr);
          persist(nextErr);
          return;
        }
 
        const data = await res.json();
        const replyText = (data && data.reply) ? data.reply : (data.message || "No reply from assistant");
        const assistantMsg = { role: "assistant", text: replyText, ts: Date.now() };
        const next = [...optimistic, assistantMsg];
        setMessages(next);
        persist(next);
       } catch (err) {
         const errMsg = { role: "assistant", text: "Network or server error. Try again.", ts: Date.now() };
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
          <span className="text-gray-700 font-medium text-sm">Chat with AI Assistant</span>
          <span className="ml-auto text-xs text-gray-400">{loading ? "Thinking..." : ""}</span>
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto p-3 bg-gray-50 rounded mb-3 space-y-3 text-sm">
          {messages.length === 0 && <div className="text-gray-500">Ask any question about your policy — e.g. "What is covered for hospitalization?"</div>}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] p-2 rounded ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                {m.role === "user" ? (
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                ) : (
                  <div className="prose prose-sm max-w-none text-sm">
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

        {authError && <div className="text-sm text-red-600 mb-2">{authError}</div>}

        <div className="flex items-center gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tokenPresent ? "Type your question... (Enter to send, Shift+Enter newline)" : "Login required to ask questions"}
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
        <h1 className="text-3xl font-bold text-indigo-700">
          Hello {userName}
        </h1>
        <button
          onClick={() => setShowEscalationModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <AlertCircle className="h-5 w-5" />
          Contact Support
        </button>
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
                Your case has been escalated. An agent will contact you soon.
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

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-8 items-stretch h-[72vh]">
 
        <div className="flex flex-col h-[80vh]">
          {/* <div className="flex-1"> */}
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            {policy ? (
              <div className="h-full flex flex-col h-[80vh]">
                <div className="flex-1 overflow-y-auto">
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
                </div>
              </div>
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
              To register a claim, visit the insurer's website or mobile app. Provide your policy details, hospital name, and hospitalization type. 
              Upload relevant documents such as the discharge summary and bills. 
              The insurer will verify and process your claim within 5 working days.
            </p>
          </div>
        </div>
 
        <div className="flex flex-col h-[80vh]">
          <div className="bg-gradient-to-b from-indigo-50 to-white shadow-xl rounded-2xl p-6 flex flex-col h-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">
              Nearest Network Hospitals
            </h3>
 
            <div className="overflow-y-auto max-h-[500px] space-y-4">
              {[
                {
                  name: "Apollo Hospital",
                  email: "contact@apollohospmumbai.in",
                  city: "Andheri, Mumbai",
                  pincode: "400053",
                  state: "Maharashtra",
                },
                {
                  name: "KIMS Hospital",
                  email: "info@kimsmumbai.com",
                  city: "Bandra West, Mumbai",
                  pincode: "400053",
                  state: "Maharashtra",
                },
                {
                  name: "Narayana Health",
                  email: "support@narayanahealth.in",
                  city: "Powai, Mumbai",
                  pincode: "400053",
                  state: "Maharashtra",
                },
                {
                  name: "Amrita Hospital",
                  email: "care@amritahospmumbai.org",
                  city: "Goregaon East, Mumbai",
                  pincode: "400053",
                  state: "Maharashtra",
                },
                {
                  name: "Aster Medcity",
                  email: "services@astermedmumbai.com",
                  city: "Navi Mumbai",
                  pincode: "400053",
                  state: "Maharashtra",
                },
              ].map((hospital, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow"
                >
                  <h4 className="text-lg font-semibold text-indigo-700 flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-indigo-500" />
                    {hospital.name}
                  </h4>
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">Email:</span> {hospital.email}
                  </p>
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">City:</span> {hospital.city}
                  </p>
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">Pincode:</span> {hospital.pincode}
                  </p>
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">State:</span> {hospital.state}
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
    </UserLayout>
  );
};
