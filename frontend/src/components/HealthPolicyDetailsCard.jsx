import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const HealthPolicyDetailsCard = ({ policy }) => {
  return (
    <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-indigo-600" />
          <h3 className="text-xl font-semibold text-gray-800">Health Policy Details</h3>
        </div>
        <span className="text-sm text-gray-600 bg-indigo-50 px-3 py-1 rounded-full">
          {policy.planType}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm text-gray-700">
        <div>
          <p className="font-medium text-gray-900">Policy Holder</p>
          <p>{policy.holderName}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Age / Gender</p>
          <p>{policy.holderAge} / {policy.holderGender}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Insurer</p>
          <p>{policy.insurer}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Tenure</p>
          <p>{policy.tenure} year(s)</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Premium</p>
          <p>₹ {policy.premium.toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Sum Insured</p>
          <p>₹ {policy.sumInsured.toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Start Date</p>
          <p>{policy.startDate}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">End Date</p>
          <p>{policy.endDate}</p>
        </div>
      </div>

      <hr className="my-6 border-gray-200" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
        <div>
          <p className="font-semibold text-indigo-600 mb-2">Coverages</p>
          <ul className="list-disc ml-5 space-y-1 text-gray-600">
            {policy.coverages.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-indigo-600 mb-2">Inclusions</p>
          <ul className="list-disc ml-5 space-y-1 text-gray-600">
            {policy.inclusions.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-indigo-600 mb-2">Exclusions</p>
          <ul className="list-disc ml-5 space-y-1 text-gray-600">
            {policy.exclusions.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
      </div>

      <div className="mt-5 bg-indigo-50 rounded-lg p-4 text-sm text-indigo-800">
         <span className="font-semibold">Health Freebie:</span> {policy.freebie}
      </div>
    </div>
  );
};
