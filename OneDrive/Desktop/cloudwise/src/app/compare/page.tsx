"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { EstimateResult } from "@/lib/types";
import { GitCompare, ArrowRight } from "lucide-react";

interface ScenarioSummary {
  shortId: string;
  name: string;
  createdAt: string;
}

interface LoadedScenario {
  shortId: string;
  name: string;
  result: EstimateResult;
}

function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function CompareContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") || "";
  const initialB = searchParams.get("b") || "";

  const [list, setList] = useState<ScenarioSummary[]>([]);
  const [idA, setIdA] = useState(initialA);
  const [idB, setIdB] = useState(initialB);
  const [scenA, setScenA] = useState<LoadedScenario | null>(null);
  const [scenB, setScenB] = useState<LoadedScenario | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          const items: ScenarioSummary[] = data.scenarios || [];
          setList(items);
          if (!initialA && items.length >= 1) setIdA(items[0].shortId);
          if (!initialB && items.length >= 2) setIdB(items[1].shortId);
        }
      })
      .catch(() => setError("Failed to load saved scenarios."))
      .finally(() => setLoading(false));
  }, [initialA, initialB]);

  useEffect(() => {
    if (!idA) return;
    fetch(`/api/scenarios/${idA}`)
      .then((r) => r.json())
      .then((d) => setScenA(d.scenario || null))
      .catch(() => setScenA(null));
  }, [idA]);

  useEffect(() => {
    if (!idB) return;
    fetch(`/api/scenarios/${idB}`)
      .then((r) => r.json())
      .then((d) => setScenB(d.scenario || null))
      .catch(() => setScenB(null));
  }, [idB]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <GitCompare className="h-6 w-6 text-indigo-600" />
          Side-by-Side Scenario Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select any two scenarios saved in MongoDB to compare architecture,
          costs, elasticity waste, and break-even timelines.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && list.length === 0 && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            No saved scenarios found in MongoDB yet. Run a simulation and click
            &ldquo;Save Scenario&rdquo; first.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to Simulator
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {list.length > 0 && (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Scenario A
            </label>
            <select
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">-- Select Scenario A --</option>
              {list.map((s) => (
                <option key={s.shortId} value={s.shortId}>
                  {s.name} ({s.shortId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Scenario B
            </label>
            <select
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">-- Select Scenario B --</option>
              {list.map((s) => (
                <option key={s.shortId} value={s.shortId}>
                  {s.name} ({s.shortId})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {idA && idB && scenA && scenB && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Metric</th>
                <th className="px-4 py-3 text-indigo-700">
                  <Link href={`/scenario/${scenA.shortId}`} className="hover:underline">
                    {scenA.name}
                  </Link>
                </th>
                <th className="px-4 py-3 text-emerald-700">
                  <Link href={`/scenario/${scenB.shortId}`} className="hover:underline">
                    {scenB.name}
                  </Link>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                [
                  "Users",
                  String(scenA.result.input.users),
                  String(scenB.result.input.users),
                ],
                [
                  "Peak / Avg RPS",
                  `${scenA.result.peakRps} / ${scenA.result.avgRps} req/s`,
                  `${scenB.result.peakRps} / ${scenB.result.avgRps} req/s`,
                ],
                [
                  "Storage / Data Out",
                  `${scenA.result.input.storageGb} GB / ${scenA.result.input.dataOutGb} GB`,
                  `${scenB.result.input.storageGb} GB / ${scenB.result.input.dataOutGb} GB`,
                ],
                [
                  "Recommended Model",
                  `${scenA.result.recommendation.serviceModel} (${scenA.result.recommendation.deploymentModel})`,
                  `${scenB.result.recommendation.serviceModel} (${scenB.result.recommendation.deploymentModel})`,
                ],
                [
                  "Cheapest Cloud Option",
                  `${scenA.result.cheapestCloudOption.label} (${inr(scenA.result.cheapestCloudOption.totalMonthlyCost)})`,
                  `${scenB.result.cheapestCloudOption.label} (${inr(scenB.result.cheapestCloudOption.totalMonthlyCost)})`,
                ],
                [
                  "Optimal Mixed Plan",
                  `${scenA.result.mixedPlan.baseReservedInstances} Res + OD = ${inr(scenA.result.mixedPlan.totalMonthlyCost)}`,
                  `${scenB.result.mixedPlan.baseReservedInstances} Res + OD = ${inr(scenB.result.mixedPlan.totalMonthlyCost)}`,
                ],
                [
                  "Over-Provisioning Waste",
                  `${scenA.result.elasticity.overProvisioningWastePct}%`,
                  `${scenB.result.elasticity.overProvisioningWastePct}%`,
                ],
                [
                  "Money Saved by Scaling",
                  `${inr(scenA.result.elasticity.moneySavedMonthly)}/mo`,
                  `${inr(scenB.result.elasticity.moneySavedMonthly)}/mo`,
                ],
                [
                  "SLA Breach Hours",
                  `${scenA.result.elasticity.slaBreachHours.length} hr(s)`,
                  `${scenB.result.elasticity.slaBreachHours.length} hr(s)`,
                ],
                [
                  "On-Premise Break-Even",
                  scenA.result.breakEven.breakEvenMonth
                    ? `Month ${scenA.result.breakEven.breakEvenMonth}`
                    : "> 48 months",
                  scenB.result.breakEven.breakEvenMonth
                    ? `Month ${scenB.result.breakEven.breakEvenMonth}`
                    : "> 48 months",
                ],
              ].map(([metric, valA, valB]) => (
                <tr key={metric}>
                  <td className="px-4 py-3 font-medium text-slate-700">{metric}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">{valA}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">{valB}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">Loading comparison...</div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
