"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Gift, Sparkles, ArrowUpRight, CheckCircle2, Wallet, Calendar } from "lucide-react";

export default function CustomerWalletHub({ customer, orders = [], cashbackPercent = 20, commissionLogs = [] }) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentYearStr = String(now.getFullYear());

  const [filterType, setFilterType] = useState("month");
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [selectedYear, setSelectedYear] = useState(currentYearStr);

  const balance = Number(customer?.walletBalance || 0);
  const totalEarned = Number(customer?.totalCashbackEarned || 0);
  const totalUsed = Number(customer?.totalCashbackUsed || 0);
  const totalReferral = Number(customer?.totalReferralEarned || 0);

  const availableYears = useMemo(() => {
    const years = new Set([now.getFullYear()]);
    orders.forEach((o) => o.createdAt && years.add(new Date(o.createdAt).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [orders]);

  const { filteredOrders, periodPurchase, periodCashback } = useMemo(() => {
    const list = orders.filter((o) => {
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      if (filterType === "day") return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === selectedDate;
      if (filterType === "month") return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` === selectedMonth;
      return String(d.getFullYear()) === selectedYear;
    });

    return {
      filteredOrders: list,
      periodPurchase: list.reduce((s, o) => s + (o.status === "cancelled" ? 0 : Number(o.totalAmount || 0)), 0),
      periodCashback: list.reduce((s, o) => s + (o.status === "delivered" ? Number(o.cashbackAmount || 0) : 0), 0),
    };
  }, [orders, filterType, selectedDate, selectedMonth, selectedYear]);
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-5 pt-6 print:pt-2 print:space-y-4">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <Link href="/customer/dashboard" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-emerald-700">
          <ArrowLeft className="w-4 h-4" /> <span>ড্যাশবোর্ডে ফিরুন</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 print:grid-cols-1">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl p-3.5 sm:p-4 text-white shadow-2xs flex flex-col justify-between gap-2.5 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold mb-1">
                <Sparkles className="w-2.5 h-2.5 text-amber-300" /> <span>কর্পোরেট ক্যাশব্যাক ওয়ালেট</span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-xl sm:text-2xl font-extrabold">৳{balance.toLocaleString("bn-BD")}</p>
                <span className="text-[11px] text-emerald-100">ব্যবহারযোগ্য ব্যালেন্স</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-white/15 shrink-0"><Gift className="w-5 h-5 text-amber-300" /></div>
          </div>

          <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-1"><ArrowUpRight className="w-3 h-3 text-amber-300" /> অর্জিত: <b>৳{totalEarned.toLocaleString("bn-BD")}</b></span>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-200" /> ব্যবহৃত: <b>৳{totalUsed.toLocaleString("bn-BD")}</b></span>
            <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold text-amber-300">{cashbackPercent.toLocaleString("bn-BD")}% শেয়ার</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4 shadow-2xs flex flex-col justify-between gap-3.5 print:col-span-1">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5 print:hidden">
            <div className="inline-flex rounded-lg bg-gray-100 p-1 text-xs font-bold">
              {[{ id: "day", name: "দিন" }, { id: "month", name: "মাস" }, { id: "year", name: "বছর" }].map((t) => (
                <button key={t.id} type="button" onClick={() => setFilterType(t.id)} className={`px-3 py-1 rounded-md transition cursor-pointer ${filterType === t.id ? "bg-emerald-600 text-white" : "text-gray-600"}`}>
                  {t.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              {filterType === "day" && <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="text-xs font-semibold border border-gray-300 rounded-lg px-2.5 py-1.5" />}
              {filterType === "month" && <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="text-xs font-semibold border border-gray-300 rounded-lg px-2.5 py-1.5" />}
              {filterType === "year" && (
                <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="text-xs font-semibold border border-gray-300 rounded-lg px-3 py-1.5">
                  {availableYears.map((yr) => <option key={yr} value={String(yr)}>{yr.toLocaleString("bn-BD", { useGrouping: false })}</option>)}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-purple-200 bg-purple-50/30 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-100 text-purple-600 shrink-0"><Wallet className="w-5 h-5" /></div>
              <div>
                <p className="text-xs text-gray-500">নির্বাচিত সময়ে মোট ক্রয়</p>
                <p className="text-lg sm:text-xl font-extrabold text-gray-900">৳{periodPurchase.toLocaleString("bn-BD")}</p>
                <p className="text-[11px] text-purple-700 font-semibold">মোট {filteredOrders.length.toLocaleString("bn-BD")} টি অর্ডার</p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-600 shrink-0"><Gift className="w-5 h-5" /></div>
              <div>
                <p className="text-xs text-gray-500">নির্বাচিত সময়ে ক্যাশব্যাক</p>
                <p className="text-lg sm:text-xl font-extrabold text-emerald-700">+৳{periodCashback.toLocaleString("bn-BD")}</p>
                <p className="text-[11px] text-emerald-700 font-semibold">কমিশন শেয়ার ({cashbackPercent.toLocaleString("bn-BD")}%)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-3.5 sm:p-5 shadow-2xs">
        <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-3">নির্বাচিত সময়ের ক্রয় ও ক্যাশব্যাক বিবরণী</h2>
        {filteredOrders.length === 0 ? (
          <p className="text-center py-6 text-xs text-gray-500 bg-gray-50 rounded-xl border border-dashed">কোনো অর্ডার পাওয়া যায়নি।</p>
        ) : (
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl">
            {filteredOrders.map((o) => (
              <div key={o._id || o.orderId} className="p-3 flex items-center justify-between gap-2 hover:bg-gray-50/60">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-gray-900">{o.orderId}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${o.status === "delivered" ? "bg-emerald-50 text-emerald-700" : o.status === "cancelled" ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"}`}>
                      {o.status === "delivered" ? "সম্পন্ন" : o.status === "cancelled" ? "বাতিল" : "চলমান"}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">{new Date(o.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold text-xs text-gray-900">৳{Number(o.totalAmount || 0).toLocaleString("bn-BD")}</p>
                  <p className="font-bold text-[11px] text-emerald-600">+৳{Number(o.cashbackAmount || 0).toLocaleString("bn-BD")}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* রেফারেল কমিশন ও অ্যাডমিন বোনাস ইতিহাস */}
      <div className="bg-white rounded-xl border border-gray-200 p-3.5 sm:p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-600" /> কমিশন ও বোনাস ইতিহাস ({commissionLogs.length})
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            মোট রেফারেল আয়: ৳{totalReferral.toLocaleString("bn-BD")}
          </span>
        </div>

        {commissionLogs.length === 0 ? (
          <p className="text-center py-6 text-xs text-gray-500 bg-gray-50 rounded-xl border border-dashed">এখনো কোনো কমিশন বা বোনাস যুক্ত হয়নি।</p>
        ) : (
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl">
            {commissionLogs.map((log) => {
              const isDeduct = log.type === "manual_deduct";
              const label = log.type === "order_commission" ? "অর্ডার কমিশন" : log.type === "manual_bonus" ? "অ্যাডমিন বোনাস" : "সমন্বয় (কর্তন)";
              return (
                <div key={log._id} className="p-3 flex items-center justify-between gap-2 hover:bg-gray-50/60">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.type === "order_commission" ? "bg-emerald-50 text-emerald-700" : log.type === "manual_bonus" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                        {label}
                      </span>
                      {log.orderId?.orderId && <span className="text-[11px] font-semibold text-gray-500">#{log.orderId.orderId}</span>}
                    </div>
                    {log.note && <p className="text-xs text-gray-700 mt-0.5 truncate">{log.note}</p>}
                    <p className="text-[11px] text-gray-400">{new Date(log.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                  <span className={`text-xs sm:text-sm font-extrabold shrink-0 ${isDeduct ? "text-rose-600" : "text-emerald-600"}`}>
                    {isDeduct ? "-" : "+"}৳{Number(log.amount || 0).toLocaleString("bn-BD")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
