import Link from "next/link";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { Scenario } from "@/models/Scenario";
import { EstimateResult } from "@/lib/types";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { ArrowLeft, GitCompare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let scenarioDoc: {
    shortId: string;
    name: string;
    createdAt: Date;
    result: EstimateResult;
  } | null = null;
  let dbError: string | null = null;

  try {
    await connectToDatabase();
    scenarioDoc = await Scenario.findOne({ shortId: id }).lean();
  } catch (err) {
    dbError =
      err instanceof Error ? err.message : "Database connection failed.";
  }

  if (dbError) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <h1 className="text-lg font-semibold">Unable to Load Scenario</h1>
        <p className="mt-1 text-sm">{dbError}</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-rose-900 underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Simulator
        </Link>
      </div>
    );
  }

  if (!scenarioDoc) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Link href="/" className="hover:text-indigo-600">
              Simulator
            </Link>
            <span>/</span>
            <span>Scenario {scenarioDoc.shortId}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {scenarioDoc.name}
          </h1>
          <p className="text-xs text-slate-500">
            Saved on {new Date(scenarioDoc.createdAt).toLocaleString("en-IN")} ·
            Shareable ID: <code className="font-mono">{scenarioDoc.shortId}</code>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/compare?a=${scenarioDoc.shortId}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <GitCompare className="h-4 w-4" />
            Compare with Another
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            New Simulation
          </Link>
        </div>
      </div>

      <ResultsDashboard
        result={scenarioDoc.result}
        scenarioId={scenarioDoc.shortId}
      />
    </div>
  );
}
