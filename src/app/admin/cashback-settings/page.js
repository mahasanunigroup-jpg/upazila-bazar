import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Gift, CheckCircle2, Wallet, Trophy } from "lucide-react";
import connectDB from "@/lib/db";
import User from "@/models/User";
import PlatformSetting from "@/models/PlatformSetting";
import { verifyAdmin } from "@/lib/adminAuth";
import { getAdminHomeRoute } from "@/lib/adminScope";
import CashbackSettingCard from "@/components/admin/CashbackSettingCard";

export const metadata = { title: "ক্যাশব্যাক কন্ট্রোল | উপজেলা বাজার" };

const rankCls = (i) =>
  i === 0 ? "bg-amber-100 text-amber-800 border border-amber-200"
  : i === 1 ? "bg-slate-200 text-slate-800"
  : i === 2 ? "bg-orange-100 text-orange-800"
  : "bg-gray-100 text-gray-600";

async function CashbackSettingsContent() {
  await connection();
  const admin = await verifyAdmin();
  if (!admin) redirect("/unauthorized");
  if (!["admin", "super_admin"].includes(admin.role)) redirect(getAdminHomeRoute(admin.role));

  await connectDB();

  const [setting, [summary = {}], topCustomersRaw] = await Promise.all([
    PlatformSetting.findOne({ key: "global_settings" }).lean(),
    User.aggregate([
      { $match: { role: "customer" } },
      { $group: { _id: null, dist: { $sum: { $ifNull: ["$totalCashbackEarned", 0] } }, used: { $sum: { $ifNull: ["$totalCashbackUsed", 0] } }, unused: { $sum: { $ifNull: ["$walletBalance", 0] } } } },
    ]),
    User.find({ role: "customer" })
      .select("name phone companyName upazila district walletBalance totalCashbackEarned totalCashbackUsed")
      .sort({ totalCashbackEarned: -1, walletBalance: -1, createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const topCustomers = JSON.parse(JSON.stringify(topCustomersRaw || []));
  const fmt = (n) => `৳${Number(n || 0).toLocaleString("bn-BD")}`;

  const statCards = [
    ["মোট বিতরণকৃত ক্যাশব্যাক", fmt(summary.dist), Gift, "text-emerald-600 bg-emerald-50"],
    ["অর্ডারে ব্যবহৃত ক্যাশব্যাক", fmt(summary.used), CheckCircle2, "text-blue-600 bg-blue-50"],
    ["অব্যবহৃত ওয়ালেট ব্যালেন্স", fmt(summary.unused), Wallet, "text-purple-600 bg-purple-50"],
  ];

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-gray-900">কাস্টমার ক্যাশব্যাক সেটিংস</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">রেজিস্টার্ড কর্পোরেট কাস্টমারদের ক্যাশব্যাক চালু/বন্ধ ও কমিশন শতাংশ নিয়ন্ত্রণ করুন।</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {statCards.map(([label, value, Icon, color]) => (
          <div key={label} className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3.5">
            <div className={`p-2.5 rounded-xl shrink-0 ${color}`}><Icon className="w-5 h-5" /></div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-500">{label}</p>
              <p className="text-lg sm:text-xl font-extrabold text-gray-900 mt-0.5">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <CashbackSettingCard initialSettings={{ isCashbackEnabled: setting?.isCashbackEnabled ?? true, customerCashbackSharePercent: setting?.customerCashbackSharePercent ?? 20 }} />
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm sm:text-base font-bold text-gray-900">কর্পোরেট কাস্টমার ওয়ালেট লিডারবোর্ড</h2>
          </div>
          <span className="text-[11px] font-semibold text-gray-500">শীর্ষ {topCustomers.length.toLocaleString("bn-BD")} জন</span>
        </div>

        {topCustomers.length === 0 ? (
          <div className="text-center py-8 text-xs sm:text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            এখনো কোনো রেজিস্টার্ড কর্পোরেট কাস্টমার পাওয়া যায়নি।
          </div>
        ) : (
          <>
            <div className="space-y-2.5 md:hidden">
              {topCustomers.map((c, i) => (
                <div key={c._id} className="p-3 rounded-xl border border-gray-200 bg-gray-50/50 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${rankCls(i)}`}>#{(i + 1).toLocaleString("bn-BD")}</span>
                      <p className="text-xs font-bold text-gray-900 truncate">{c.name}</p>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 truncate">{c.phone}{c.upazila ? ` • ${c.upazila}` : ""}</p>
                  </div>
                  <div className="text-right shrink-0 bg-white px-2.5 py-1.5 rounded-lg border border-gray-100">
                    <p className="text-xs font-extrabold text-emerald-700">ব্যালেন্স: {fmt(c.walletBalance)}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">অর্জিত: {fmt(c.totalCashbackEarned)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                    {["র‍্যাংক", "কাস্টমার ও প্রতিষ্ঠান", "এলাকা", "মোট অর্জিত", "ব্যবহৃত", "বর্তমান ব্যালেন্স"].map((h, idx) => (
                      <th key={h} className={`py-2.5 px-3 font-semibold ${idx >= 3 ? "text-right" : ""}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {topCustomers.map((c, i) => (
                    <tr key={c._id} className="hover:bg-gray-50/60">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${rankCls(i)}`}>#{(i + 1).toLocaleString("bn-BD")}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-gray-900">{c.name}</p>
                        <p className="text-[11px] text-gray-500">{c.phone}{c.companyName ? ` • ${c.companyName}` : ""}</p>
                      </td>
                      <td className="py-2.5 px-3 text-gray-600">{[c.upazila, c.district].filter(Boolean).join(", ") || "—"}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-700">{fmt(c.totalCashbackEarned)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{fmt(c.totalCashbackUsed)}</td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700">{fmt(c.walletBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function CashbackSettingsPage() {
  return (
    <div className="p-3.5 sm:p-6">
      <Suspense fallback={<div className="h-64 max-w-4xl bg-gray-100 rounded-xl animate-pulse" />}>
        <CashbackSettingsContent />
      </Suspense>
    </div>
  );
}
