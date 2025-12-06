import React, { useState } from "react";
import { Info } from "lucide-react";
import { useTranslation } from "react-i18next";

export const WhatWeOffer = () => {
  const { t } = useTranslation();
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
      >
        <Info className="h-5 w-5" />
        {t("whatWeOffer")}
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 sm:w-2/3 md:w-1/2">
            <h2 className="text-2xl font-bold text-indigo-700 mb-4">{t("whatWeOffer")}</h2>
            <ul className="list-disc list-inside space-y-3 text-gray-700 text-sm">
              <li>{t("offerItem1")}</li>
              <li>{t("offerItem2")}</li>
              <li>{t("offerItem3")}</li>
              <li>{t("offerItem4")}</li>
              <li>{t("offerItem5")}</li>
              <li>{t("offerItem6")}</li>
            </ul>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
