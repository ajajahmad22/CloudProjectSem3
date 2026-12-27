import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const rollNo = process.env.ROLL_NO || "2300320100000";
  const rawCommit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.COMMIT_SHA ||
    "local-dev";
  const commit = rawCommit.slice(0, 7);

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}
