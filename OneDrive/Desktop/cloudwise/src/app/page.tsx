"use client";

import { useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/config/cloudwise.config";
import { runEstimate } from "@/lib/estimator";
import { EstimateResult, WorkloadInput } from "@/lib/types";
import { WorkloadForm } from "@/components/WorkloadForm";
import { ResultsDashboard } from "@/components/ResultsDashboard";

const DEFAULT_TEMPLATE = WORKLOAD_TEMPLATES[0];

const INITIAL_INPUT: WorkloadInput = {
  name: DEFAULT_TEMPLATE.label,
  users: DEFAULT_TEMPLATE.users,
  storageGb: DEFAULT_TEMPLATE.storageGb,
  dataOutGb: DEFAULT_TEMPLATE.dataOutGb,
  osControlNeeded: DEFAULT_TEMPLATE.osControlNeeded,
  dataMustStayOnCampus: DEFAULT_TEMPLATE.dataMustStayOnCampus,
  iaasVmSize: "medium",
  trafficCurve: [...DEFAULT_TEMPLATE.trafficCurve],
};

export default function HomePage() {
  const [input, setInput] = useState<WorkloadInput>(INITIAL_INPUT);
  const [result, setResult] = useState<EstimateResult>(() =>
    runEstimate(INITIAL_INPUT)
  );
  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleRun = (nextInput: WorkloadInput) => {
    setSavedUrl(null);
    setSaveError(null);
    setResult(runEstimate(nextInput));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save scenario.");
      }
      setSavedUrl(data.url);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save scenario."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            CloudWise Service-Model & Cost Advisor
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulate 24-hour elasticity, compare ABES Cloud pricing models, and
            save shareable architecture scenarios.
          </p>
        </div>
      </div>

      <WorkloadForm value={input} onChange={setInput} onRun={handleRun} />

      <ResultsDashboard
        result={result}
        onSave={handleSave}
        saving={saving}
        savedUrl={savedUrl}
        saveError={saveError}
      />
    </div>
  );
}
