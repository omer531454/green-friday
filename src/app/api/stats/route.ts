import { NextResponse } from "next/server";
import { fetchPublicStats } from "@/lib/stats";
import { computeProgress } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Public aggregated statistics. Contains no personal data. */
export async function GET() {
  const stats = await fetchPublicStats();
  if (!stats) return NextResponse.json({ error: "Statistieken zijn tijdelijk niet beschikbaar." }, { status: 503 });
  return NextResponse.json(
    {
      ...stats,
      remaining: Math.max(0, stats.campaign_goal - stats.trees_pledged),
      progress_percentage: Math.round(computeProgress(stats) * 10) / 10,
    },
    { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=30" } },
  );
}
