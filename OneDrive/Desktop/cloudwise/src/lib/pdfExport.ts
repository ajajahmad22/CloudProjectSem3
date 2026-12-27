import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { EstimateResult } from "@/lib/types";

function formatInr(n: number): string {
  return `INR ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function exportScenarioPdf(result: EstimateResult, scenarioId?: string) {
  const doc = new jsPDF();
  const title = result.input.name || "CloudWise Workload Scenario";

  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text("CloudWise - Cloud Architecture & Cost Report", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Scenario: ${title}${scenarioId ? ` (ID: ${scenarioId})` : ""} | Generated: ${new Date().toLocaleDateString("en-IN")}`,
    14,
    25
  );

  // Workload summary
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("1. Workload & Recommendation", 14, 35);

  autoTable(doc, {
    startY: 39,
    head: [["Parameter", "Value"]],
    body: [
      ["Users", String(result.input.users)],
      ["Peak / Avg Traffic", `${result.peakRps} req/s peak | ${result.avgRps} req/s avg`],
      ["Storage", `${result.input.storageGb} GB`],
      ["Data Transfer Out", `${result.input.dataOutGb} GB`],
      ["OS-Level Control Needed", result.input.osControlNeeded ? "Yes" : "No"],
      ["Data Must Stay on Campus", result.input.dataMustStayOnCampus ? "Yes" : "No"],
      [
        "Recommended Architecture",
        `${result.recommendation.serviceModel} (${result.recommendation.deploymentModel} Cloud)`,
      ],
      ["Reason", result.recommendation.reason],
    ],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  // Monthly Cost Comparison
  const afterSummaryY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(12);
  doc.text("2. Monthly Cost Comparison (30-Day Month)", 14, afterSummaryY);

  autoTable(doc, {
    startY: afterSummaryY + 4,
    head: [["Option", "Compute", "Storage", "Transfer", "Total / Month"]],
    body: result.costs.map((c) => [
      c.label,
      formatInr(c.computeCost),
      formatInr(c.storageCost),
      formatInr(c.transferCost),
      formatInr(c.totalMonthlyCost),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  // Elasticity & Bonus Insights
  const afterCostsY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(12);
  doc.text("3. Elasticity, Mixed Plan & Break-Even", 14, afterCostsY);

  const breachText =
    result.elasticity.slaBreachHours.length > 0
      ? result.elasticity.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
      : "None (0 hours)";

  autoTable(doc, {
    startY: afterCostsY + 4,
    head: [["Metric", "Result"]],
    body: [
      ["Elasticity VM Model", result.elasticity.vmLabel],
      ["Peak Instances Needed", String(result.elasticity.peakInstances)],
      ["Over-Provisioning Waste", `${result.elasticity.overProvisioningWastePct}%`],
      ["Money Saved by Scaling", `${formatInr(result.elasticity.moneySavedMonthly)} / month`],
      ["SLA Breach Hours (1h scale-up delay)", breachText],
      [
        "Optimal Mixed Plan",
        `${result.mixedPlan.baseReservedInstances} Reserved + On-Demand Peaks = ${formatInr(result.mixedPlan.totalMonthlyCost)} / mo`,
      ],
      [
        "On-Premise Break-Even",
        result.breakEven.breakEvenMonth
          ? `Month ${result.breakEven.breakEvenMonth} (vs ${result.breakEven.comparedCloudOption})`
          : "Does not break even within 48 months",
      ],
    ],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`${safeName}-cloudwise-report.pdf`);
}
