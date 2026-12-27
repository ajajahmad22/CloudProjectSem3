"use client";

import { EstimateResult } from "@/lib/types";
import { exportScenarioPdf } from "@/lib/pdfExport";
import {
  AlertTriangle,
  Award,
  BookmarkPlus,
  CheckCircle2,
  Copy,
  Download,
  Layers,
  TrendingDown,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ResultsDashboardProps {
  result: EstimateResult;
  scenarioId?: string;
  onSave?: () => void;
  saving?: boolean;
  savedUrl?: string | null;
  saveError?: string | null;
}

function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function ResultsDashboard({
  result,
  scenarioId,
  onSave,
  saving,
  savedUrl,
  saveError,
}: ResultsDashboardProps) {
  const { recommendation, costs, cheapestCloudOption, elasticity, mixedPlan, breakEven } =
    result;

  const copyShareUrl = () => {
    if (!savedUrl && !scenarioId) return;
    const path = savedUrl || `/scenario/${scenarioId}`;
    const full = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(full);
  };

  return (
    <div className="space-y-6">
      {/* 1. Recommendation Card */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-slate-50 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                <Award className="h-3.5 w-3.5" />
                Recommended: {recommendation.serviceModel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                <Layers className="h-3.5 w-3.5" />
                {recommendation.deploymentModel} Cloud
              </span>
            </div>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
              {recommendation.reason}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {recommendation.matchedRules.map((rule) => (
                <span
                  key={rule}
                  className="rounded-md border border-indigo-100 bg-white px-2 py-0.5 text-xs font-medium text-indigo-700"
                >
                  {rule}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportScenarioPdf(result, scenarioId)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>

            {onSave && (
              <button
                type="button"
                onClick={onSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
              >
                <BookmarkPlus className="h-4 w-4" />
                {saving ? "Saving..." : "Save Scenario"}
              </button>
            )}
          </div>
        </div>

        {savedUrl && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                Saved to MongoDB! Shareable URL:{" "}
                <a href={savedUrl} className="font-semibold underline">
                  {savedUrl}
                </a>
              </span>
            </div>
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 shadow-sm hover:bg-emerald-100"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </button>
          </div>
        )}

        {saveError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            Could not save scenario: {saveError}
          </div>
        )}
      </div>

      {/* 2. Monthly Cost Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Cost Comparison (30-Day Month)
              </h3>
              <p className="text-xs text-slate-500">
                Compute, Storage (₹2/GB), and Data Transfer Out (₹5/GB) shown separately.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              Cheapest Cloud: {cheapestCloudOption.label}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Option</th>
                  <th className="py-2.5 px-2 text-right">Compute</th>
                  <th className="py-2.5 px-2 text-right">Storage</th>
                  <th className="py-2.5 px-2 text-right">Transfer</th>
                  <th className="py-2.5 pl-2 text-right">Total / Mo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {costs.map((c) => {
                  const isCheapest = c.optionId === cheapestCloudOption.optionId;
                  return (
                    <tr
                      key={c.optionId}
                      className={isCheapest ? "bg-emerald-50/60" : ""}
                    >
                      <td className="py-3 pr-3">
                        <div className="font-medium text-slate-900">
                          {c.label}
                        </div>
                        <div className="text-xs text-slate-500">{c.notes}</div>
                      </td>
                      <td className="px-2 py-3 text-right font-mono text-xs text-slate-700">
                        {inr(c.computeCost)}
                      </td>
                      <td className="px-2 py-3 text-right font-mono text-xs text-slate-700">
                        {inr(c.storageCost)}
                      </td>
                      <td className="px-2 py-3 text-right font-mono text-xs text-slate-700">
                        {inr(c.transferCost)}
                      </td>
                      <td className="py-3 pl-2 text-right font-mono text-sm font-bold text-slate-900">
                        {inr(c.totalMonthlyCost)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <h3 className="mb-1 text-base font-semibold text-slate-900">
            Cost Breakdown Chart
          </h3>
          <p className="mb-4 text-xs text-slate-500">
            Stacked monthly cost in ₹ by component.
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costs} margin={{ top: 8, right: 8, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="serviceModel"
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip
                  formatter={(v) => inr(Number(v ?? 0))}
                  contentStyle={{ borderRadius: 10, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="computeCost" name="Compute" stackId="a" fill="#4f46e5" />
                <Bar dataKey="storageCost" name="Storage" stackId="a" fill="#0ea5e9" />
                <Bar dataKey="transferCost" name="Transfer" stackId="a" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Bonus: Optimal Mixed Plan */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <TrendingDown className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Bonus: Optimal Mixed Plan ({mixedPlan.vmLabel})
              </h3>
              <p className="text-sm text-slate-600">
                Automatically found cheapest mix:{" "}
                <span className="font-semibold text-slate-900">
                  {mixedPlan.baseReservedInstances} Reserved base instance
                  {mixedPlan.baseReservedInstances === 1 ? "" : "s"}
                </span>{" "}
                (40% off, 720 hrs) + On-Demand instances for peaks ={" "}
                <span className="font-bold text-indigo-700">
                  {inr(mixedPlan.totalMonthlyCost)}/mo
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <div className="text-slate-500">Reserved Base</div>
              <div className="font-mono font-semibold text-slate-900">
                {inr(mixedPlan.reservedComputeCost)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <div className="text-slate-500">On-Demand Peaks</div>
              <div className="font-mono font-semibold text-slate-900">
                {inr(mixedPlan.onDemandPeakComputeCost)}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 px-3 py-2">
              <div className="text-emerald-700">Saved vs On-Demand</div>
              <div className="font-mono font-semibold text-emerald-800">
                {inr(mixedPlan.savingsVsOnDemand)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Elasticity Simulator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Elasticity Simulator (24-Hour Curve · {elasticity.vmLabel})
            </h3>
            <p className="text-xs text-slate-500">
              Target utilisation 70%, min 1 instance, 1-hour scale-up delay.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <div className="text-slate-500">Over-Provisioning Waste</div>
              <div className="text-base font-bold text-slate-900">
                {elasticity.overProvisioningWastePct}%
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs">
              <div className="text-emerald-700">Money Saved by Scaling</div>
              <div className="text-base font-bold text-emerald-800">
                {inr(elasticity.moneySavedMonthly)}/mo
              </div>
            </div>
            <div
              className={`rounded-xl border px-3.5 py-2 text-xs ${
                elasticity.slaBreachHours.length > 0
                  ? "border-rose-200 bg-rose-50"
                  : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <div
                className={
                  elasticity.slaBreachHours.length > 0
                    ? "text-rose-700"
                    : "text-emerald-700"
                }
              >
                SLA Breach Hours
              </div>
              <div
                className={`text-base font-bold ${
                  elasticity.slaBreachHours.length > 0
                    ? "text-rose-800"
                    : "text-emerald-800"
                }`}
              >
                {elasticity.slaBreachHours.length} hr(s)
              </div>
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={elasticity.hourly}
              margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="hourLabel" tick={{ fontSize: 11 }} stroke="#64748b" />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#64748b" />
              <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="neededInstances"
                name="Instances Needed"
                fill="#6366f1"
                radius={[4, 4, 0, 0]}
              />
              <Line
                type="stepAfter"
                dataKey="activeInstances"
                name="Active Instances (1h delay)"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
              />
              <Line
                type="monotone"
                dataKey="fixedPeakInstances"
                name="Fixed Peak Provisioning"
                stroke="#ef4444"
                strokeDasharray="5 5"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {elasticity.slaBreachHours.length > 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <span className="font-semibold">
                SLA Breaches caused by 1-hour scale-up delay at hours:
              </span>{" "}
              {elasticity.slaBreachHours
                .map((h) => `${String(h).padStart(2, "0")}:00`)
                .join(", ")}
              . New instances requested during a traffic jump only begin serving
              traffic in the following hour.
            </div>
          </div>
        )}
      </div>

      {/* 5. Bonus: Break-Even Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Bonus: On-Premise vs Cloud Break-Even Analysis (48 Months)
            </h3>
            <p className="text-xs text-slate-500">
              Comparing {breakEven.onPremiseServersNeeded} On-Premise server(s)
              (₹2,40,000 upfront each + ₹3,000/mo upkeep) vs{" "}
              {breakEven.comparedCloudOption} ({inr(breakEven.cloudMonthlyCost)}/mo).
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {breakEven.breakEvenMonth
              ? `Break-even at Month ${breakEven.breakEvenMonth}`
              : "Cloud stays cheaper for 48+ months"}
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakEven.points}
              margin={{ top: 8, right: 12, left: 10, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="month"
                tickFormatter={(m) => `M${m}`}
                tick={{ fontSize: 11 }}
                stroke="#64748b"
              />
              <YAxis
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                tick={{ fontSize: 11 }}
                stroke="#64748b"
              />
              <Tooltip
                formatter={(v) => inr(Number(v ?? 0))}
                labelFormatter={(m) => `Month ${m}`}
                contentStyle={{ borderRadius: 10, fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="onPremiseCumulative"
                name="On-Premise Cumulative"
                stroke="#0f172a"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="cloudCumulative"
                name={`Cloud (${breakEven.comparedCloudOption})`}
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
