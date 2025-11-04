import { UserLayout } from '../../layout/UserLayout';
import { Building2, Send, ArrowUpRight } from 'lucide-react';
import { HealthPolicyDetailsCard } from '../../components/HealthPolicyDetailsCard';

export const HealthPolicyDashboard = () => {
  const hospitals = ["Apollo Hospital", "KIMS", "Narayana Health", "Amrita Hospital", "Aster Medcity"];

  const policy = {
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
  };

  return (
    <UserLayout>
      <div className="mt-10">
        <h1 className="text-3xl font-bold text-indigo-700 mb-8">
          Hello {policy.holderName.split(" ")[0]} 
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-8">

          <div className="flex flex-col gap-6">
            <HealthPolicyDetailsCard policy={policy} />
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


          <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6 flex flex-col">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Help & Support</h3>

            <div className="bg-gray-50 rounded-lg flex flex-col justify-between h-[380px]">

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="bg-indigo-100 text-indigo-800 p-3 rounded-lg self-start w-fit max-w-[80%]">
                  Hi! How can I assist you?
                </div>
              </div>

              {/* Input */}
              <div className="mt-10 border-t border-gray-200 p-3 bg-white rounded-b-lg">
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
