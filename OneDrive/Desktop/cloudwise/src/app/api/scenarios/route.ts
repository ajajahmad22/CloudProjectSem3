import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { runEstimate, validateWorkloadInput } from "@/lib/estimator";
import { Scenario } from "@/models/Scenario";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    const scenarios = await Scenario.find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .select("shortId name createdAt input.users input.iaasVmSize result.peakRps result.recommendation result.cheapestCloudOption")
      .lean();

    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch scenarios.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = validateWorkloadInput(body);

    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid workload input." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const result = runEstimate(validation.data);
    const shortId = crypto.randomBytes(4).toString("hex");
    const name =
      validation.data.name ||
      `${result.recommendation.serviceModel} (${result.recommendation.deploymentModel}) - ${validation.data.users} users`;

    const doc = await Scenario.create({
      shortId,
      name,
      input: { ...validation.data, name },
      result,
    });

    return NextResponse.json(
      {
        id: doc.shortId,
        url: `/scenario/${doc.shortId}`,
        scenario: doc,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save scenario.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
