import { UserLayout } from "../../layout/UserLayout";
import { Bot, Send, ArrowUpRight, Car, ShieldCheck, HeartPulse } from "lucide-react";
import { WhatWeOffer } from "../../components/WhatWeOffer";

export const PolicyDetailMotorDashboard = () => {
  const userName = "Hareesh";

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
              <p><strong>Policy Start Date:</strong> 01 Jan 2025</p>
              <p><strong>Policy End Date:</strong> 31 Dec 2025</p>
              <p><strong>Premium Amount:</strong> ₹8,450</p>
              <p><strong>IDV:</strong> ₹5,00,000</p>
              <p><strong>Insurer:</strong> ABC Motors Insurance</p>
              <p><strong>Coverages:</strong> Own Damage + Third Party</p>
              <p><strong>OD Premium:</strong> ₹5,000</p>
              <p><strong>TP Premium:</strong> ₹3,450</p>
              <p><strong>Vehicle Reg No:</strong> KL-07-BN-2234</p>
              <p><strong>Mfg Year:</strong> 2022</p>
              <p><strong>Vehicle Make:</strong> Hyundai</p>
              <p><strong>Vehicle Model:</strong> i20 Asta</p>
              <p><strong>Fuel Type:</strong> Petrol</p>
              <p><strong>NCB:</strong> 25%</p>
              <p><strong>Package Type:</strong> Comprehensive</p>
              <p><strong>Policy Holder Name:</strong> John Mathew</p>
              <p><strong>Policy Holder Address:</strong> Kakkanad, Kochi</p>
              <p><strong>Pincode:</strong> 682030</p>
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
