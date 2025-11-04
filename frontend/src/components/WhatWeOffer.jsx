import React, { useState } from "react";
import { Info } from "lucide-react";

export const WhatWeOffer = () => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
      >
        <Info className="h-5 w-5" />
        What We Offer
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 sm:w-2/3 md:w-1/2">
            <h2 className="text-2xl font-bold text-indigo-700 mb-4">What We Offer</h2>
            <ul className="list-disc list-inside space-y-3 text-gray-700 text-sm">
              <li>Comprehensive health insurance coverage for individuals and families.</li>
              <li>Cashless treatment in 10,000+ hospitals across India.</li>
              <li>24x7 teleconsultation and wellness rewards program.</li>
              <li>Critical illness riders with up to ₹50 Lakh coverage.</li>
              <li>Tax benefits under Section 80D of the Income Tax Act.</li>
              <li>Easy online claims and policy management via mobile app.</li>
            </ul>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
