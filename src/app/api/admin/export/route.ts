import { NextResponse } from "next/server";
import { assertAdmin } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/supabase/server";
import { pledgeOf, type Participant } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Escape for CSV and neutralize spreadsheet formula injection. */
function cell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const admin = await assertAdmin();
  if (!admin) return NextResponse.json({ error: "Niet toegestaan." }, { status: 403 });
  const svc = getServiceSupabase();
  const { data, error } = await svc.from("participants").select("*, tree_pledges(*)").order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const header = [
    "referentie", "voornaam", "achternaam", "email", "status", "aangemeld_op", "goedgekeurd_op",
    "foto_toestemming_promotie", "boom_status", "toegezegd_op", "geplant_op", "plantlocatie", "plantproject",
    "certificaatnummer", "certificaat_verzonden_op",
  ];
  const rows = (data as Participant[]).map((p) => {
    const t = pledgeOf(p);
    return [
      p.reference, p.first_name, p.last_name, p.email, p.status, p.created_at, p.approved_at,
      p.photo_marketing_consent ? "ja" : "nee", t?.status ?? "geen", t?.pledged_at, t?.planted_at,
      t?.planting_location, t?.planting_project, t?.certificate_number, t?.certificate_sent_at,
    ].map(cell).join(",");
  });
  await svc.from("audit_log").insert({ actor: admin.email, action: "csv_export" });
  const csv = "﻿" + [header.map(cell).join(","), ...rows].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="green-friday-registraties-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
