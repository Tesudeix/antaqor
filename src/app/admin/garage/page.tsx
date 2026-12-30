import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import dbConnect from "@/lib/mongodb";
import { getAdminSession } from "@/lib/adminAuth";
import GarageBooking from "@/models/GarageBooking";
import GarageWarranty from "@/models/GarageWarranty";

export const dynamic = "force-dynamic";

async function markCalled(form: FormData) {
  "use server";
  if (!(await getAdminSession())) return;
  await dbConnect();
  await GarageBooking.updateOne({ _id: String(form.get("id")) }, { status: "called" });
  revalidatePath("/admin/garage");
}

async function saveWarranty(form: FormData) {
  "use server";
  if (!(await getAdminSession())) return;
  const v = (k: string) => String(form.get(k) || "").trim();
  const code = v("code").toUpperCase();
  if (!code || !v("film") || !v("installedAt")) return;
  await dbConnect();
  await GarageWarranty.updateOne(
    { code },
    { film: v("film"), installedAt: v("installedAt"), expiresAt: v("expiresAt") },
    { upsert: true, runValidators: true }
  );
  revalidatePath("/admin/garage");
}

const input = "block w-full border border-current/30 bg-transparent px-3 py-2";

export default async function GarageAdmin() {
  if (!(await getAdminSession())) notFound();
  await dbConnect();
  const [bookings, warranties] = await Promise.all([
    GarageBooking.find().sort({ createdAt: -1 }).limit(200).lean(),
    GarageWarranty.find().sort({ _id: -1 }).limit(200).lean(),
  ]);
  return (
    <div className="space-y-10 p-4">
      <section>
        <h1 className="mb-4 text-2xl font-semibold">76 GARAGE: цагийн хүсэлт</h1>
        {bookings.length === 0 && <p>Хүсэлт алга.</p>}
        {bookings.map((b) => (
          <div key={String(b._id)} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-current/20 py-3">
            <b>{b.date} {b.time}</b>
            <span>{b.name}</span>
            <a className="underline" href={`tel:+976${b.phone}`}>{b.phone}</a>
            <span>{b.service === "ppf" ? "PPF" : `${b.car}, ${b.film}`}</span>
            {b.note && <span className="w-full opacity-70">{b.note}</span>}
            {b.status === "new" ? (
              <form action={markCalled}>
                <input type="hidden" name="id" value={String(b._id)} />
                <button className="border border-current/40 px-3 py-1">Залгасан</button>
              </form>
            ) : (
              <span className="opacity-60">Залгасан</span>
            )}
          </div>
        ))}
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Баталгааны карт</h2>
        <form action={saveWarranty} className="grid max-w-3xl gap-3 sm:grid-cols-2">
          <label>Код<input name="code" required maxLength={32} className={input} /></label>
          <label>Хальс<input name="film" required maxLength={80} className={input} /></label>
          <label>Наасан огноо<input name="installedAt" type="date" required className={input} /></label>
          <label>Дуусах огноо (хоосон бол насан туршийн)<input name="expiresAt" type="date" className={input} /></label>
          <button className="border border-current/40 px-4 py-2">Хадгалах</button>
        </form>
        {warranties.map((w) => (
          <p key={String(w._id)} className="border-b border-current/20 py-2">
            <b>{w.code}</b> {w.film}, {w.installedAt} / {w.expiresAt || "насан туршийн"}
          </p>
        ))}
      </section>
    </div>
  );
}
