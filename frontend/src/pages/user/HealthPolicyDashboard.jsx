import React, { useEffect, useState, useRef } from 'react';
import { UserLayout } from '../../layout/UserLayout';
import { Building2, Send, Bot } from 'lucide-react'; // added Bot
import { HealthPolicyDetailsCard } from '../../components/HealthPolicyDetailsCard';
 
export const HealthPolicyDashboard = () => {
  const [policy, setPolicy] = useState(null);
  const [userName, setUserName] = useState("User");
 
  const ensureArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try { return JSON.parse(v); } catch { return typeof v === "string" ? v.split(",").map(s=>s.trim()) : [String(v)]; }
  };
 
  useEffect(() => {
    const loadFromLocal = () => {
      try {
        const raw = localStorage.getItem("latest_summary");
        const prod = localStorage.getItem("latest_product");
        if (raw && prod === "health") {
          const s = JSON.parse(raw);
          const mapped = {
            holderName: s.policy_holder_name || s.policyholder_name || s.policy_holder || s.policyholder || s.holderName || "",
            holderAge: s.policy_holder_age || s.policyholder_age || s.policy_holder_age || s.holderAge || "",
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
          setPolicy(mapped);
          if (mapped.holderName) setUserName(mapped.holderName.split(" ")[0]);
          return true;
        }
      } catch (e) { console.warn(e); }
      return false;
    };
 
    const tryLocal = loadFromLocal();
    if (!tryLocal) {
      // fallback: fetch from backend display endpoint for current user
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
          const health = policies.reverse().find(p=>p.product==="health");
          if (health && health.raw_details && health.raw_details.granular_data) {
            const gd = health.raw_details.granular_data;
            const mapped = {
              holderName: gd.policy_holder_name || gd.policyholder_name || gd.policy_holder || "",
              holderAge: gd.policy_holder_age || gd.policyholder_age || "",
              holderGender: gd.policy_holder_gender || gd.policyholder_gender || s.holderGender || "",
              planType: gd.plan_type || "",
              insurer: gd.insurer || "",
              startDate: gd.policy_start_date || "",
              endDate: gd.policy_end_date || "",
              tenure: gd.policy_tenure || "",
              premium: gd.premiumamount || 0,
              sumInsured: gd.suminsured || 0,
              waitingPeriod: gd.waiting_period || "",
              coverages: ensureArray(gd.coverages),
              inclusions: ensureArray(gd.inclusions || gd.inclusion),
              exclusions: ensureArray(gd.exclusions || gd.exclusion),
              freebie: gd.health_freebie || gd.freebie || ""
            };
            setPolicy(mapped);
            if (mapped.holderName) setUserName(mapped.holderName.split(" ")[0]);
          }
        } catch (e) { console.error(e); }
      })();
    }
  }, []);
 
  // ChatAssistant: simple ChatGPT-like interface that uses backend /api/llm/chatbot
  const ChatAssistant = ({ policyNumberProp }) => {
    // resolve policy number: use provided prop -> localStorage -> backend fallback
    const [resolvedPolicyNumber, setResolvedPolicyNumber] = useState(policyNumberProp || localStorage.getItem("latest_policy_number") || "");
    const storageKey = `chat_history_${policyNumber}`;
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [authError, setAuthError] = useState("");
    const listRef = useRef(null);
 
    // persist/load by the resolved policy number (update storageKey when resolved)
    useEffect(() => {
      const key = `chat_history_${resolvedPolicyNumber || "latest"}`;
      try {
        const raw = localStorage.getItem(key);
        if (raw) setMessages(JSON.parse(raw));
      } catch (e) { console.warn(e); }
    }, [resolvedPolicyNumber]);
 
    useEffect(() => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    }, [messages]);
 
    const persist = (next) => {
      const key = `chat_history_${resolvedPolicyNumber || "latest"}`;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) { /* ignore */ }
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
                <div className="whitespace-pre-wrap text-sm">{m.text}</div>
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
      <div className="mt-10">
        <h1 className="text-3xl font-bold text-indigo-700 mb-8">
          Hello {userName}
        </h1>
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-8">
          <div className="flex flex-col gap-6">
            <div>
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
                  holderName: "John Abraham",
                  holderAge: 34,
                  holderGender: "Male",
                  planType: "Family Floater - Platinum",
                  insurer: "Saral Bima Health Insurance",
                  startDate: "15 Feb 2024",
                  endDate: "14 Feb 2025",
                  tenure: 1,
                  premium: 18500,
                  sumInsured: 1000000,
                  waitingPeriod: "3 years for pre-existing diseases",
                  coverages: ["Hospitalization Expenses", "Ambulance Charges", "Day Care Treatments", "Domiciliary Treatment"],
                  inclusions: ["Cashless Facility", "Pre and Post Hospitalization", "Annual Health Checkup"],
                  exclusions: ["Cosmetic Surgery", "Fertility Treatments", "Non-Allopathic Treatments"],
                  freebie: "Free Dental Checkup and 15% discount on lab tests"
                }} />
              )}
            </div>
            <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Health Claim Registration Procedure</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                To register a claim, visit the insurer’s website or mobile app. Provide your policy details, hospital name, and hospitalization type. 
                Upload relevant documents such as the discharge summary and bills. 
                The insurer will verify and process your claim within 5 working days.
              </p>
            </div>
          </div>

        <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6 flex flex-col">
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


          <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Help & Support
              </h3>
 
              {/* Chat UI */}
              <ChatAssistant />
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  );
};
