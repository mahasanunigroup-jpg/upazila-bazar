import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import Link from "next/link";
import connectDB from "@/lib/db";
import User from "@/models/User";

const fmtMins = (m) => (m >= 60 ? `${Math.floor(m / 60)} ঘণ্টা ${m % 60} মিনিট` : `${m} মিনিট`);

async function HistoryContent() {
  const token = (await cookies()).get("token")?.value;
  if (!token) redirect("/login");

  let sellerId;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET));
    sellerId = payload.userId || payload.id;
  } catch { redirect("/login"); }

  await connectDB();
  const s = await User.findById(sellerId)
    .select("shopName isShopOpen autoSchedule shopOpenTime shopCloseTime shopLastOpenedAt shopLogs")
    .lean();

  const now = new Date();
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
  const nowT = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  const inTime = Boolean(s?.shopOpenTime && s?.shopCloseTime && (s.shopOpenTime <= s.shopCloseTime ? nowT >= s.shopOpenTime && nowT <= s.shopCloseTime : nowT >= s.shopOpenTime || nowT <= s.shopCloseTime));
  const isOpen = s?.autoSchedule ? inTime : (s?.isShopOpen ?? true);

  let startTs = s?.shopLastOpenedAt ? new Date(s.shopLastOpenedAt).getTime() : null;
  if (!startTs && isOpen && s?.autoSchedule && s?.shopOpenTime) {
    const [oh, om] = s.shopOpenTime.split(":").map(Number);
    const dNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
    dNow.setHours(oh, om, 0, 0);
    startTs = dNow.getTime();
  }
  const bonus = isOpen && startTs ? Math.max(0, Math.round((now.getTime() - startTs) / 60000)) : 0;

  const logs = (s?.shopLogs || []).map((l) => ({
    date: l.date,
    mins: (l.durationMinutes || 0) + (l.date === todayStr ? bonus : 0),
  }));

  return (
    <div className="space-y-3">
      <div className="bg-white border border-emerald-100 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-2">
        <div>
          <h1 className="font-bold text-slate-800 text-sm sm:text-base">দৈনিক দোকান খোলা থাকার ইতিহাস</h1>
          <p className="text-xs text-slate-500">{s?.shopName || "আমার দোকান"} · মোট {logs.length} দিনের রেকর্ড</p>
        </div>
       <Link
  href="/seller/dashboard"
  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition"
>
  ← ড্যাশবোর্ড
</Link>

      </div>

      <div className="space-y-2">
        {logs.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-xs text-slate-400">কোনো লগ পাওয়া যায়নি</div>
        ) : (
          logs.map((l, i) => (
            <div key={i} className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-slate-700">📅 {l.date}</span>
              <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                {fmtMins(l.mins)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function ShopHistoryPage() {
  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5">
      <Suspense fallback={<div className="h-48 bg-emerald-50/70 rounded-2xl animate-pulse" />}>
        <HistoryContent />
      </Suspense>
    </div>
  );
}
