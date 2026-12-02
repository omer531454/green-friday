import { NextResponse, type NextRequest } from "next/server";
import { assertAdmin } from "@/lib/admin";
import { buildCertificate, CertificateError } from "@/lib/certificate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Generates (preview/download) the certificate PDF for a planted tree. Admin only. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await assertAdmin())) return NextResponse.json({ error: "Niet toegestaan." }, { status: 403 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Ongeldig ID." }, { status: 400 });
  try {
    const { pdf, filename } = await buildCertificate(id);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof CertificateError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error("[certificate]", e);
    return NextResponse.json({ error: "Certificaat genereren mislukt." }, { status: 500 });
  }
}
