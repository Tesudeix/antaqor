import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { sendEmail } from "@/lib/email";
import GarageBooking from "@/models/GarageBooking";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// POST — /sample дээрх нээлттэй маягт. Нэвтрэх шаардлагагүй.
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object") return bad("Буруу хүсэлт");
    body = parsed as Record<string, unknown>;
  } catch {
    return bad("Буруу хүсэлт");
  }

  // Honeypot: хүнд харагдахгүй талбар бөглөгдсөн бол бот.
  if (str(body.website, 10)) return NextResponse.json({ ok: true });

  const data = {
    name: str(body.name, 80),
    phone: str(body.phone, 20),
    date: str(body.date, 10),
    time: str(body.time, 5),
    service: body.service === "ppf" ? ("ppf" as const) : ("wrap" as const),
    car: str(body.car, 80),
    film: str(body.film, 80),
    note: str(body.note, 500),
  };
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(new Date());
  if (!data.name) return bad("Нэр шаардлагатай");
  if (!/^\d{8}$/.test(data.phone)) return bad("Утасны дугаар буруу");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || isNaN(Date.parse(data.date)) || data.date < today) return bad("Өдөр буруу");
  if (!/^1\d:00$/.test(data.time)) return bad("Цаг буруу");

  if (!rateLimit(`garage:${clientIp(req.headers)}`, { max: 5, windowMs: 60 * 60_000 }).ok) {
    return bad("Дэндүү олон хүсэлт", 429);
  }

  try {
    await dbConnect();
    await GarageBooking.create(data);
  } catch (e) {
    console.error("[garage] booking save failed", e);
    return bad("Хадгалж чадсангүй", 500);
  }

  // Хүсэлт хадгалагдсан тул мэйл амжилтгүй болсон ч хэрэглэгчид алдаа өгөхгүй.
  const to = process.env.GARAGE_NOTIFY_EMAIL;
  if (to) {
    const lines = [
      ["Нэр", data.name],
      ["Утас", data.phone],
      ["Хүссэн цаг", `${data.date} ${data.time}`],
      ["Үйлчилгээ", data.service === "ppf" ? "PPF" : "Өнгө солих хальс"],
      ["Машин", data.car],
      ["Өнгө", data.film],
      ["Нэмэлт", data.note],
    ].filter(([, v]) => v);
    try {
      await sendEmail({
        to,
        subject: `76 GARAGE: шинэ хүсэлт, ${data.phone}`,
        html: lines.map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`).join(""),
        text: lines.map(([k, v]) => `${k}: ${v}`).join("\n"),
      });
    } catch (e) {
      console.error("[garage] notify failed", e);
    }
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
