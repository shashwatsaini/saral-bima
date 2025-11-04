import { UserLayout } from '../../layout/UserLayout';
import { CarFront, Building2, Send, ArrowUpRight, Bot } from 'lucide-react';
import { MotorPolicyDetailsCard } from '../../components/MotorPolicyDetailsCard';

export const MotorPolicyDashboard = () => {

  const garages = [
    "Maruti Service Masters",
    "Tata Authorized Workshop",
    "Nippon Toyota Service Center",
    "Popular Hyundai Workshop"
  ];

  const policy = {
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
    Coverages: [
      "Own Damage Cover",
      "Third Party Liability",
      "Personal Accident Cover (Driver)",
      "Accessories Cover"
    ]
  };

  return (
    <UserLayout>
      <div className="mt-10">
        <h1 className="text-3xl font-bold text-indigo-700 mb-8">
          Hello {policy.PolicyHolderName.split(" ")[0]}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr_1fr] gap-6 sm:gap-8">

          <div className="flex flex-col gap-6 sm:gap-8">
            <MotorPolicyDetailsCard policy={policy} />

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

        <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6 flex flex-col">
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

          <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6 flex flex-col">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Help & Support</h3>

            <div className="bg-gray-50 rounded-lg flex flex-col justify-between h-[380px]">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="bg-indigo-100 text-indigo-800 p-3 rounded-lg self-start w-fit max-w-[80%]">
                  Hi! How can I help you with your motor policy?
                </div>
              </div>

              <div className="border-t border-gray-200 p-3 bg-white rounded-b-lg">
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
