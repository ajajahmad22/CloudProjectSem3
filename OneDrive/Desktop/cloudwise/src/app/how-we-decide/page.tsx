import { RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudwise.config";
import { BookOpen, Cpu, ShieldCheck, Scale } from "lucide-react";

export default function HowWeDecidePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <BookOpen className="h-6 w-6 text-indigo-600" />
          How We Decide: Rules, Parameters & Rate Card
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Every recommendation and cost calculation in CloudWise is deterministic
          and derived from the rules and ABES Cloud rate card below.
        </p>
      </div>

      {/* System Parameters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
          <Cpu className="h-5 w-5 text-indigo-600" />
          System Parameters (<code>src/config/cloudwise.config.ts</code>)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <div className="text-xs text-slate-500">Target Utilisation</div>
            <div className="text-lg font-bold text-slate-900">
              {SYSTEM_PARAMETERS.targetUtilisation * 100}% per instance
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <div className="text-xs text-slate-500">Minimum Instances</div>
            <div className="text-lg font-bold text-slate-900">
              {SYSTEM_PARAMETERS.minInstances} at every hour
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <div className="text-xs text-slate-500">Scale-Up Delay</div>
            <div className="text-lg font-bold text-slate-900">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} hour (next-hour traffic)
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 font-mono text-xs text-indigo-900">
          Instances needed in an hour = max(1, ceil(requests_per_second / (instance_capacity × 0.70)))
        </div>
      </div>

      {/* Recommendation Rules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            Deployment Model Rules
          </h2>
          <ul className="space-y-3 text-sm text-slate-700">
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R1 · Hybrid:</span>{" "}
              Data must stay on campus <strong>AND</strong> peak traffic exceeds
              a single on-premise server&apos;s 70% capacity (&gt; 280 req/s).
              Sensitive data stays on campus; burst load goes to public cloud.
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R2 · Private:</span>{" "}
              Data must stay on campus <strong>AND</strong> peak traffic fits
              within campus hardware (≤ 280 req/s).
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R3 · Public:</span>{" "}
              No campus data-residency requirement. Best elasticity and zero
              upfront hardware CapEx.
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">Community (Reference):</span>{" "}
              Shared multi-institution infrastructure (e.g., across AKTU/ABES
              colleges) when multiple campuses share compliance needs.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <Scale className="h-5 w-5 text-indigo-600" />
            Service Model Rules
          </h2>
          <ul className="space-y-3 text-sm text-slate-700">
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R4 · On-Premise:</span>{" "}
              Private campus deployment <strong>AND</strong> OS-level control is
              required.
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R5 · IaaS:</span>{" "}
              OS-level control is needed (custom kernel, system packages, or
              low-level networking).
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R6 · SaaS:</span>{" "}
              No OS control needed, SaaS (₹150/user/mo) is cheaper than PaaS &amp;
              IaaS, and peak traffic ≤ 120 req/s.
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">R7 · PaaS:</span>{" "}
              No OS control needed and workload has custom/elastic traffic;
              managed runtime with auto-scaling.
            </li>
          </ul>
        </div>
      </div>

      {/* Rate Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          ABES Cloud Rate Card (Fictional)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Option</th>
                <th className="py-2 px-4">Price</th>
                <th className="py-2 pl-4">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(RATE_CARD.iaas).map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2.5 pr-4 font-medium">{vm.name}</td>
                  <td className="px-4 py-2.5">₹{vm.pricePerHour} / hour</td>
                  <td className="py-2.5 pl-4">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-4 font-medium">Reserved IaaS (any size)</td>
                <td className="px-4 py-2.5">40% off, charged for all 720 hours/mo</td>
                <td className="py-2.5 pl-4">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">{RATE_CARD.paas.name}</td>
                <td className="px-4 py-2.5">₹{RATE_CARD.paas.pricePerHour} / hour</td>
                <td className="py-2.5 pl-4">{RATE_CARD.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">{RATE_CARD.saas.name}</td>
                <td className="px-4 py-2.5">₹{RATE_CARD.saas.pricePerUserPerMonth} / user / month</td>
                <td className="py-2.5 pl-4">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">{RATE_CARD.onPremise.name}</td>
                <td className="px-4 py-2.5">₹2,40,000 over 36 mo + ₹3,000/mo upkeep</td>
                <td className="py-2.5 pl-4">{RATE_CARD.onPremise.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">Storage</td>
                <td className="px-4 py-2.5">₹{RATE_CARD.storagePerGbMonth} / GB-month</td>
                <td className="py-2.5 pl-4">–</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">Data transfer out</td>
                <td className="px-4 py-2.5">₹{RATE_CARD.dataTransferOutPerGb} / GB</td>
                <td className="py-2.5 pl-4">–</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
