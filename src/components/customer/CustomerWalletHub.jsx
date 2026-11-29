"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Gift,
  Sparkles,
  ArrowUpRight,
  CheckCircle2,
  Wallet,
  Printer,
  Calendar,
} from "lucide-react";

export default function CustomerWalletHub({
  customer,
  orders = [],
  cashbackPercent = 20,
}) {
  const now = new Date();
  // const todayStr = now.toISOString().split("T")[0];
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

  const availableYears = useMemo(() => {
    const years = new Set([now.getFullYear()]);
    orders.forEach((o) => {
      if (o.createdAt) years.add(new Date(o.createdAt).getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [orders]);

  const { filteredOrders, periodPurchase, periodCashback } = useMemo(() => {
    const list = orders.filter((o) => {
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);

      if (filterType === "day") {
        const orderDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return orderDay === selectedDate;
      }
      if (filterType === "month") {
        const orderMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return orderMonth === selectedMonth;
      }
      if (filterType === "year") {
        return String(d.getFullYear()) === selectedYear;
      }
      return false;
    });

    const purchaseSum = list.reduce(
      (sum, o) =>
        sum + (o.status === "cancelled" ? 0 : Number(o.totalAmount || 0)),
      0,
    );
    const cashbackSum = list.reduce(
      (sum, o) =>
        sum + (o.status === "delivered" ? Number(o.cashbackAmount || 0) : 0),
      0,
    );

    return {
      filteredOrders: list,
      periodPurchase: purchaseSum,
      periodCashback: cashbackSum,
    };
  }, [orders, filterType, selectedDate, selectedMonth, selectedYear]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6 pt-6 print:pt-2 print:space-y-4">
      {/* শুধুমাত্র প্রিন্টের সময় দেখাবে এমন পরিষ্কার হেডার */}
      <div className="hidden print:block border-b-2 border-gray-800 pb-3 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-gray-900">
              উপজেলা বাজার
            </h1>
            <p className="text-xs text-gray-600">
              ক্রয় ও ক্যাশব্যাক লেনদেন বিবরণী
            </p>
          </div>
          <div className="text-right text-xs text-gray-700">
            <p className="font-bold">
              কাস্টমার: {customer?.name || "সম্মানিত ক্রেতা"}
            </p>
            {customer?.phone && <p>মোবাইল: {customer.phone}</p>}
            <p>
              প্রিন্ট তারিখ:{" "}
              {new Date().toLocaleDateString("bn-BD", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
      </div>

      {/* উপরের নেভিগেশন ও প্রিন্ট বাটন (প্রিন্টের সময় লুকানো থাকবে) */}
      <div className="flex items-center justify-between gap-2 print:hidden">
        <Link
          href="/customer/dashboard"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ড্যাশবোর্ডে ফিরুন</span>
        </Link>

        {/* <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition cursor-pointer shadow-2xs"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>রিপোর্ট প্রিন্ট</span>
        </button> */}
      </div>

      {/* উপরের ওয়ালেট ও আয়-ব্যয় গ্রিড */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 print:grid-cols-1">
        {/* সবুজ ক্যাশব্যাক ওয়ালেট কার্ড (প্রিন্টের সময় লুকানো থাকবে) */}
        {/* সবুজ ক্যাশব্যাক ওয়ালেট কার্ড (কম্প্যাক্ট ও স্লিম) */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl p-3.5 sm:p-4 text-white shadow-2xs flex flex-col justify-between gap-2.5 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold mb-1">
                <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                <span>কর্পোরেট ক্যাশব্যাক ওয়ালেট</span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-xl sm:text-2xl font-extrabold">
                  ৳{balance.toLocaleString("bn-BD")}
                </p>
                <span className="text-[11px] text-emerald-100">
                  ব্যবহারযোগ্য ব্যালেন্স
                </span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-white/15 shrink-0">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
          </div>

          <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="text-emerald-100">অর্জিত:</span>
              <span className="font-bold">
                ৳{totalEarned.toLocaleString("bn-BD")}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-200 shrink-0" />
              <span className="text-emerald-100">ব্যবহৃত:</span>
              <span className="font-bold">
                ৳{totalUsed.toLocaleString("bn-BD")}
              </span>
            </div>

            <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold text-amber-300 shrink-0">
              {cashbackPercent.toLocaleString("bn-BD")}% শেয়ার
            </span>
          </div>
        </div>

        {/* ডান পাশের ২ কলাম: দিন / মাস / বছর অনুযায়ী আয় ও ব্যয় */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4 print:col-span-1 print:border-0 print:p-0 print:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 print:hidden">
            <div className="inline-flex rounded-lg bg-gray-100 p-1 text-xs font-bold">
              {[
                { id: "day", name: "দিন (Day)" },
                { id: "month", name: "মাস (Month)" },
                { id: "year", name: "বছর (Year)" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
                    filterType === tab.id
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {tab.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              {filterType === "day" && (
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-xs sm:text-sm font-semibold border border-gray-300 rounded-lg px-2.5 py-1.5 outline-none"
                />
              )}
              {filterType === "month" && (
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="text-xs sm:text-sm font-semibold border border-gray-300 rounded-lg px-2.5 py-1.5 outline-none"
                />
              )}
              {filterType === "year" && (
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="text-xs sm:text-sm font-semibold border border-gray-300 rounded-lg px-3 py-1.5 outline-none"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr.toLocaleString("bn-BD", { useGrouping: false })}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 print:grid-cols-2">
            <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/30 flex items-center gap-3.5 print:border-gray-300 print:bg-white">
              <div className="p-3 rounded-xl bg-purple-100 text-purple-600 shrink-0 print:hidden">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  নির্বাচিত সময়ে মোট ক্রয় (ব্যয়)
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-0.5">
                  ৳{periodPurchase.toLocaleString("bn-BD")}
                </p>
                <p className="text-[11px] text-purple-700 font-semibold mt-0.5 print:text-gray-600">
                  মোট {filteredOrders.length.toLocaleString("bn-BD")} টি অর্ডার
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 flex items-center gap-3.5 print:border-gray-300 print:bg-white">
              <div className="p-3 rounded-xl bg-emerald-100 text-emerald-600 shrink-0 print:hidden">
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  নির্বাচিত সময়ে ক্যাশব্যাক (আয়)
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-0.5">
                  +৳{periodCashback.toLocaleString("bn-BD")}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5 print:text-gray-600">
                  প্ল্যাটফর্ম কমিশন শেয়ার (
                  {cashbackPercent.toLocaleString("bn-BD")}%)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 flex items-center gap-3.5 print:border-gray-300 print:bg-white">
        <div className="p-3 rounded-xl bg-emerald-100 text-emerald-600 shrink-0 print:hidden">
          <Gift className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs sm:text-sm font-medium text-gray-500">
            নির্বাচিত সময়ে ক্যাশব্যাক (আয়)
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-0.5">
            +৳{periodCashback.toLocaleString("bn-BD")}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-0.5 print:text-gray-600">
            প্ল্যাটফর্ম কমিশন শেয়ার ({cashbackPercent.toLocaleString("bn-BD")}%)
          </p>
        </div>
      </div>


      {/* নিচের লেনদেন ও অর্ডার রিপোর্ট টেবিল */}

      <div className="bg-white rounded-xl border border-gray-200 p-3.5 sm:p-5 shadow-2xs print:border-0 print:p-0 print:shadow-none">
        <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-3">
          নির্বাচিত সময়ের ক্রয় ও ক্যাশব্যাক বিবরণী
        </h2>

        {filteredOrders.length === 0 ? (
          <div className="text-center py-8 text-xs sm:text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            নির্বাচিত দিন, মাস বা বছরে কোনো অর্ডার পাওয়া যায়নি।
          </div>
        ) : (
          <>
            {/* মোবাইল ভিউ (স্ক্রল ছাড়াই এক স্ক্রিনে সব তথ্য) */}
            <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl md:hidden print:hidden">
              {filteredOrders.map((o) => (
                <div
                  key={o._id || o.orderId}
                  className="p-3 flex items-center justify-between gap-2 hover:bg-gray-50/60"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs text-gray-900">
                        {o.orderId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          o.status === "delivered"
                            ? "bg-emerald-50 text-emerald-700"
                            : o.status === "cancelled"
                              ? "bg-red-50 text-red-600"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {o.status === "delivered"
                          ? "সম্পন্ন"
                          : o.status === "cancelled"
                            ? "বাতিল"
                            : "চলমান"}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      {new Date(o.createdAt).toLocaleDateString("bn-BD", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-xs text-gray-900">
                      ৳{Number(o.totalAmount || 0).toLocaleString("bn-BD")}
                    </p>
                    <p className="font-bold text-[11px] text-emerald-600 mt-0.5">
                      +৳{Number(o.cashbackAmount || 0).toLocaleString("bn-BD")}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* ডেস্কটপ ও প্রিন্ট ভিউ */}
            <div className="hidden md:block print:block border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                    <th className="py-2.5 px-3 font-semibold">তারিখ</th>
                    <th className="py-2.5 px-3 font-semibold">অর্ডার আইডি</th>
                    <th className="py-2.5 px-3 font-semibold">স্ট্যাটাস</th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      ক্রয় (ব্যয়)
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      ক্যাশব্যাক (আয়)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((o) => (
                    <tr
                      key={o._id || o.orderId}
                      className="hover:bg-gray-50/60"
                    >
                      <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">
                        {new Date(o.createdAt).toLocaleDateString("bn-BD", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-gray-800 whitespace-nowrap">
                        {o.orderId}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.status === "delivered"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {o.status === "delivered" ? "সম্পন্ন" : "চলমান"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-gray-900 text-right whitespace-nowrap">
                        ৳{Number(o.totalAmount || 0).toLocaleString("bn-BD")}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600 text-right whitespace-nowrap">
                        +৳
                        {Number(o.cashbackAmount || 0).toLocaleString("bn-BD")}
                      </td>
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
