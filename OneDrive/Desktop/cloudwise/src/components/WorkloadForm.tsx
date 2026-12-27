"use client";

import { useState } from "react";
import {
  IaasVmSize,
  RATE_CARD,
  WORKLOAD_TEMPLATES,
} from "@/config/cloudwise.config";
import { WorkloadInput } from "@/lib/types";
import { Sparkles, Play } from "lucide-react";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onRun: (input: WorkloadInput) => void;
}

export function WorkloadForm({ value, onChange, onRun }: WorkloadFormProps) {
  const [csvText, setCsvText] = useState("");
  const [csvError, setCsvError] = useState<string | null>(null);

  const applyTemplate = (templateId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const next: WorkloadInput = {
      ...value,
      name: tpl.label,
      users: tpl.users,
      storageGb: tpl.storageGb,
      dataOutGb: tpl.dataOutGb,
      osControlNeeded: tpl.osControlNeeded,
      dataMustStayOnCampus: tpl.dataMustStayOnCampus,
      trafficCurve: [...tpl.trafficCurve],
    };
    onChange(next);
    onRun(next);
  };

  const updateHour = (hour: number, raw: string) => {
    const parsed = Math.max(0, Number(raw) || 0);
    const nextCurve = [...value.trafficCurve];
    nextCurve[hour] = parsed;
    onChange({ ...value, trafficCurve: nextCurve });
  };

  const applyCsvCurve = () => {
    const parts = csvText
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length !== 24) {
      setCsvError(`Expected 24 numbers, got ${parts.length}.`);
      return;
    }
    const nums = parts.map(Number);
    if (nums.some((n) => !Number.isFinite(n) || n < 0)) {
      setCsvError("All 24 values must be non-negative numbers.");
      return;
    }
    setCsvError(null);
    onChange({ ...value, trafficCurve: nums });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Workload Configuration
          </h2>
          <p className="text-sm text-slate-500">
            Choose a startup template or enter your 24-hour traffic curve.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRun(value)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Play className="h-4 w-4" />
          Simulate & Estimate
        </button>
      </div>

      {/* Templates */}
      <div className="mb-6">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
          Quick Templates
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {WORKLOAD_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50/60"
            >
              <div className="text-sm font-semibold text-slate-800">
                {tpl.label}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {tpl.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Basic Parameters */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Scenario Name (optional)
          </label>
          <input
            type="text"
            value={value.name ?? ""}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder="e.g. ABES Hostel Portal v1"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Users
          </label>
          <input
            type="number"
            min={1}
            value={value.users}
            onChange={(e) =>
              onChange({ ...value, users: Math.max(1, Number(e.target.value) || 1) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Storage (GB)
          </label>
          <input
            type="number"
            min={0}
            value={value.storageGb}
            onChange={(e) =>
              onChange({
                ...value,
                storageGb: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Data Transfer Out (GB)
          </label>
          <input
            type="number"
            min={0}
            value={value.dataOutGb}
            onChange={(e) =>
              onChange({
                ...value,
                dataOutGb: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Constraints & VM size */}
      <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={value.osControlNeeded}
            onChange={(e) =>
              onChange({ ...value, osControlNeeded: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          OS-level control needed
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={value.dataMustStayOnCampus}
            onChange={(e) =>
              onChange({ ...value, dataMustStayOnCampus: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Data must stay on campus
        </label>

        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-700">IaaS VM Size:</span>
          <select
            value={value.iaasVmSize ?? "medium"}
            onChange={(e) =>
              onChange({ ...value, iaasVmSize: e.target.value as IaasVmSize })
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            {Object.values(RATE_CARD.iaas).map((vm) => (
              <option key={vm.id} value={vm.id}>
                {vm.shortName} (₹{vm.pricePerHour}/hr, {vm.capacityRps} req/s)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 24-Hour Traffic Curve */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            24-Hour Traffic Curve (requests / sec)
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste 24 comma-separated values..."
              className="w-56 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={applyCsvCurve}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
            >
              Apply
            </button>
          </div>
        </div>
        {csvError && (
          <p className="mb-2 text-xs font-medium text-rose-600">{csvError}</p>
        )}

        <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-12">
          {value.trafficCurve.map((rps, hour) => (
            <div key={hour} className="flex flex-col">
              <label className="mb-0.5 text-center text-[11px] font-medium text-slate-500">
                {String(hour).padStart(2, "0")}h
              </label>
              <input
                type="number"
                min={0}
                value={rps}
                onChange={(e) => updateHour(hour, e.target.value)}
                className="w-full rounded-md border border-slate-200 px-1.5 py-1 text-center text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
