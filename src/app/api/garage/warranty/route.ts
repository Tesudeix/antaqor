import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import GarageWarranty from "@/models/GarageWarranty";

// GET ?code= — картын кодоор баталгаа шалгах. Хувийн мэдээлэл буцаахгүй.
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "").trim().toUpperCase().slice(0, 32);
  if (!rateLimit(`garage-w:${clientIp(req.headers)}`, { max: 20, windowMs: 10 * 60_000 }).ok) {
    return NextResponse.json({ error: "Дэндүү олон хүсэлт" }, { status: 429 });
  }
  try {
    await dbConnect();
    const w = code ? await GarageWarranty.findOne({ code }).lean() : null;
    if (!w) return NextResponse.json({ error: "Код олдсонгүй" }, { status: 404 });
    return NextResponse.json({ film: w.film, installedAt: w.installedAt, expiresAt: w.expiresAt });
  } catch (e) {
    console.error("[garage] warranty lookup failed", e);
    return NextResponse.json({ error: "Алдаа гарлаа" }, { status: 500 });
  }
}
