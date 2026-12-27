import { NextRequest, NextResponse } from "next/server";
import { runEstimate, validateWorkloadInput } from "@/lib/estimator";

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

    const result = runEstimate(validation.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message =
      err instanceof SyntaxError
        ? "Malformed JSON request body."
        : "Failed to process estimate.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
