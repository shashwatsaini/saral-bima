import React from 'react';
import { CarFront } from 'lucide-react';

export const MotorPolicyDetailsCard = ({ policy }) => {
  return (
    <div className="bg-white shadow-xl shadow-purple-100 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CarFront className="h-6 w-6 text-indigo-600" />
          <h3 className="text-xl font-semibold text-gray-800">Motor Policy Details</h3>
        </div>
        <span className="text-sm text-gray-500 bg-indigo-50 px-3 py-1 rounded-full">
          {policy.PackageType}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-700">
        <div>
          <p className="font-medium text-gray-900">Registration No</p>
          <p>{policy.VehRegistrationNo}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Make / Model</p>
          <p>{policy.VehMake} {policy.VehModel}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Manufacturing Year</p>
          <p>{policy.MfgYear}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Fuel</p>
          <p>{policy.Fuel}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">IDV</p>
          <p>₹ {policy.IDV.toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">NCB</p>
          <p>{policy.NCB}</p>
        </div>
      </div>

      <hr className="my-4 border-gray-200" />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-700">
        <div>
          <p className="font-medium text-gray-900">Policy Start</p>
          <p>{policy.PolicyStartDate}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Policy End</p>
          <p>{policy.PolicyEndDate}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Premium</p>
          <p>₹ {policy.PremiumAmount.toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Own Damage Premium</p>
          <p>₹ {policy.OD_Premium.toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Third Party Premium</p>
          <p>₹ {policy.TP_Premium.toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium text-gray-900">Insurer</p>
          <p>{policy.Insurer}</p>
        </div>
      </div>

      <hr className="my-4 border-gray-200" />

      <div>
        <p className="font-semibold text-indigo-600 mb-2">Coverages</p>
        <ul className="list-disc ml-5 space-y-1 text-gray-600">
          {policy.Coverages.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4 bg-indigo-50 rounded-lg p-3 text-sm text-indigo-800">
         <span className="font-semibold">Policy Holder:</span> {policy.PolicyHolderName}, {policy.PolicyHolderAddress} - {policy.PolicyHolderPincode}
      </div>
    </div>
  );
};
