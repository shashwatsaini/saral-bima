import React from 'react';
import jsPDF from "jspdf";
import "jspdf-autotable";

const PolicySummaryDisplay = ({ summary }) => {
    const isHealth = (localStorage.getItem("latest_product") || "").toLowerCase() === "health";

    // Helper: try jsPDF save, fallback to blob + anchor download
    const saveDoc = (doc, filename) => {
        try {
            // preferred - library-provided save
            if (typeof doc.save === "function") {
                doc.save(filename);
                return;
            }
        } catch (err) {
            // continue to blob fallback
            console.warn("doc.save failed, falling back to blob download", err);
        }

        try {
            // fallback: output blob and download via anchor
            if (typeof doc.output === "function") {
                const blob = doc.output("blob");
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = filename;
                // append to DOM to make click work on some browsers
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
                return;
            }
        } catch (err) {
            console.error("Blob fallback failed for PDF download", err);
        }

        // final fallback
        alert("Failed to generate PDF download in this environment.");
    };

    const generatePdf = () => {
        if (!summary) {
            alert("No summary available to generate PDF.");
            return;
        }

        try {
            const doc = new jsPDF({ unit: "pt", format: "a4" });
            const margin = 40;
            const pageWidth = doc.internal.pageSize.getWidth();
            const usableWidth = pageWidth - margin * 2;
            const title = "Policy Summary";
            const now = new Date().toLocaleString();

            // Header
            doc.setFillColor(99, 102, 241);
            doc.rect(0, 0, pageWidth, 70, "F");
            doc.setFontSize(20);
            doc.setTextColor(255, 255, 255);
            doc.text(title, margin, 44);
            doc.setFontSize(10);
            doc.text(`Generated: ${now}`, pageWidth - margin, 44, { align: "right" });

            doc.setDrawColor(230, 230, 250);
            doc.setLineWidth(0.5);
            doc.line(margin, 80, pageWidth - margin, 80);

            const s = summary;
            const covArr = Array.isArray(s.coverages) ? s.coverages : (typeof s.coverages === "string" ? s.coverages.split(",") : []);

            let rows = [];
            if (isHealth) {
                rows = [
                    ["Policy Number", s.policy_number || "-"],
                    ["Insurer", s.insurer || "-"],
                    ["Policy Holder", s.policy_holder_name || s.policyholder_name || "-"],
                    ["Sum Insured", s.suminsured || s.sum_insured || "-"],
                    ["Premium", s.premiumamount || s.premium || "-"],
                    ["Policy Start", s.policy_start_date || "-"],
                    ["Policy End", s.policy_end_date || "-"]
                ];
            } else {
                rows = [
                    ["Policy Number", s.policy_number || "-"],
                    ["Insurer", s.insurer || "-"],
                    ["Vehicle", `${s.veh_make || s.vehMake || "-"} ${s.veh_model || s.vehModel || "-"}`.trim()],
                    ["Registration No", s.veh_registration_no || s.veh_reg_no || "-"],
                    ["IDV", s.idv || "-"],
                    ["Premium", s.premiumamount || s.premium || "-"],
                    ["Policy Start", s.policy_start_date || "-"],
                    ["Policy End", s.policy_end_date || "-"]
                ];
            }

            let cursorY = 100;

            doc.setTextColor(34, 34, 34);
            doc.setFontSize(12);
            doc.autoTable({
                startY: cursorY,
                theme: "striped",
                headStyles: { fillColor: [99, 102, 241], textColor: 255, halign: "left" },
                styles: { fontSize: 10, cellPadding: 6 },
                columnStyles: { 0: { cellWidth: 160 }, 1: { cellWidth: usableWidth - 160 } },
                body: rows
            });

            // move cursor after table
            cursorY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 10 : cursorY + 120;

            // Benefits
            const benefits = Array.isArray(s.benefits) ? s.benefits : (s.benefits ? (typeof s.benefits === "string" ? s.benefits.split(",") : []) : []);
            if (benefits.length && cursorY < doc.internal.pageSize.getHeight() - margin) {
                doc.setFontSize(12);
                doc.setTextColor(75, 85, 99);
                doc.text("Benefits:", margin, cursorY);
                cursorY += 14;
                doc.setFontSize(10);
                const bullets = benefits.map((b, i) => `${i + 1}. ${b}`).join("\n");
                const splitB = doc.splitTextToSize(bullets, usableWidth);
                if (cursorY + splitB.length * 12 > doc.internal.pageSize.getHeight() - margin) {
                    doc.addPage();
                    cursorY = margin;
                }
                doc.text(splitB, margin, cursorY);
            }

            // Footer
            const footerY = doc.internal.pageSize.getHeight() - 40;
            doc.setFontSize(9);
            doc.setTextColor(120, 120, 120);
            doc.text("Generated by SaralBima App", margin, footerY);
            doc.text(`Policy Type: ${isHealth ? "Health" : "Motor"}`, pageWidth - margin, footerY, { align: "right" });

            // final save using fallback helper
            saveDoc(doc, `policy-summary-${Date.now()}.pdf`);
        } catch (error) {
            console.error("PDF generation error:", error);
            alert("Failed to generate PDF. Please try again.");
        }
    };

    // No summary yet — show empty state
    if (!summary) {
        return (
            <div className="flex flex-col h-full">
                <h2 className="text-xl font-semibold text-gray-700 mb-4">Policy Summary</h2>
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center text-gray-500">
                        <p className="text-sm">No summary yet. Upload a policy to generate.</p>
                    </div>
                </div>
            </div>
        );
    }

    // Summary exists — show details and download button
    const s = summary;
    const cov = Array.isArray(s.coverages) ? s.coverages : (typeof s.coverages === "string" ? s.coverages.split(",") : []);

    return (
        <div className="flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-semibold text-gray-700">Policy Summary</h2>
                {/* <button 
                    onClick={generatePdf} 
                    className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition"
                >
                    Download PDF
                </button> */}
            </div>

            {isHealth ? (
                <div>
                    <h3 className="text-lg font-semibold mb-3">Health Policy Summary</h3>
                    <div className="space-y-2 text-sm text-gray-700">
                        <div className="flex justify-between"><strong>Policy Number:</strong> <span>{s.policy_number || "-"}</span></div>
                        <div className="flex justify-between"><strong>Insurer:</strong> <span>{s.insurer || "-"}</span></div>
                        <div className="flex justify-between"><strong>Holder:</strong> <span>{s.policy_holder_name || s.policyholder_name || "-"}</span></div>
                        <div className="flex justify-between"><strong>Sum Insured:</strong> <span>{s.suminsured || s.sum_insured || "-"}</span></div>
                        <div className="flex justify-between"><strong>Premium:</strong> <span>{s.premiumamount || s.premium || "-"}</span></div>
                        <div className="flex justify-between"><strong>Coverages:</strong> <span>{cov.join(", ")}</span></div>
                        <div className="flex justify-between"><strong>Policy Start:</strong> <span>{s.policy_start_date || "-"}</span></div>
                        <div className="flex justify-between"><strong>Policy End:</strong> <span>{s.policy_end_date || "-"}</span></div>
                    </div>
                </div>
            ) : (
                <div>
                    <h3 className="text-lg font-semibold mb-3">Motor Policy Summary</h3>
                    <div className="space-y-2 text-sm text-gray-700">
                        <div className="flex justify-between"><strong>Policy Number:</strong> <span>{s.policy_number || "-"}</span></div>
                        <div className="flex justify-between"><strong>Insurer:</strong> <span>{s.insurer || "-"}</span></div>
                        <div className="flex justify-between"><strong>Vehicle:</strong> <span>{(s.veh_make || s.vehMake || "-") + " " + (s.veh_model || s.vehModel || "-")}</span></div>
                        <div className="flex justify-between"><strong>Reg No:</strong> <span>{s.veh_registration_no || s.veh_reg_no || "-"}</span></div>
                        <div className="flex justify-between"><strong>IDV:</strong> <span>{s.idv || "-"}</span></div>
                        <div className="flex justify-between"><strong>Premium:</strong> <span>{s.premiumamount || s.premium || "-"}</span></div>
                        <div className="flex justify-between"><strong>Coverages:</strong> <span>{cov.join(", ")}</span></div>
                        <div className="flex justify-between"><strong>Policy Start:</strong> <span>{s.policy_start_date || "-"}</span></div>
                        <div className="flex justify-between"><strong>Policy End:</strong> <span>{s.policy_end_date || "-"}</span></div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PolicySummaryDisplay;