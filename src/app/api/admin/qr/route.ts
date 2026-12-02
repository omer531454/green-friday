import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { assertAdmin } from "@/lib/admin";
import { qrTarget } from "@/lib/qr";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await assertAdmin())) return NextResponse.json({ error: "Niet toegestaan." }, { status: 403 });
  const format = req.nextUrl.searchParams.get("format") === "svg" ? "svg" : "png";
  const { url, isProduction } = qrTarget(req.nextUrl.origin);
  const suffix = isProduction ? "" : "-PREVIEW";
  const opts = { errorCorrectionLevel: "H" as const, margin: 2, color: { dark: "#0b2a1a", light: "#ffffff" } };

  if (format === "svg") {
    const svg = await QRCode.toString(url, { ...opts, type: "svg" });
    return new NextResponse(svg, {
      headers: { "Content-Type": "image/svg+xml", "Content-Disposition": `attachment; filename="green-friday-qr${suffix}.svg"` },
    });
  }
  const png = await QRCode.toBuffer(url, { ...opts, type: "png", width: 2048 });
  return new NextResponse(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Content-Disposition": `attachment; filename="green-friday-qr${suffix}.png"` },
  });
}
