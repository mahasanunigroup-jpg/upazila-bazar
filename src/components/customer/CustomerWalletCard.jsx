"use client";

import { useState, useMemo } from "react";
import { Gift, Sparkles, ArrowUpRight, CheckCircle2 } from "lucide-react";

export default function CustomerWalletCard({
  customer,
  orders = [],
  cashbackPercent = 20,
}) {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentYearStr = String(now.getFullYear());

  const [filterType, setFilterType] = useState("month"); // "day" | "month" | "year"
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [selectedYear, setSelectedYear] = useState(currentYearStr);

  const balance = Number(customer?.walletBalance || 0);
  const totalUsed = Number(customer?.totalCashbackUsed || 0);

  // অর্ডার থেকে উপলব্ধ বছরগুলো বের করা
  const availableYears = useMemo(() => {
    const years = new Set([now.getFullYear()]);
    orders.forEach((o) => {
      if (o.createdAt) years.add(new Date(o.createdAt).getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [orders]);

  // নির্বাচিত দিন, মাস বা বছর অনুযায়ী ক্যাশব্যাক আয়ের হিসাব
  const { periodCashback, periodOrderCount, periodLabel } = useMemo(() => {
    const deliveredOrders = orders.filter((o) => {
      if (o.status !== "delivered" || !o.createdAt) return false;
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

    const earned = deliveredOrders.reduce(
      (sum, o) => sum + Number(o.cashbackAmount || 0),
      0
    );

    let label = "";
    if (filterType === "day") {
      const dayText = new Date(selectedDate).toLocaleDateString("bn-BD", {
        day: "numeric",
        month: "short",
      });
      label = `দিনের ক্যাশব্যাক (${dayText})`;
    } else if (filterType === "month") {
      const [y, m] = selectedMonth.split("-");
      const monthText = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("bn-BD", {
        month: "long",
      });
      label = `মাসের ক্যাশব্যাক (${monthText})`;
    } else {
      const yrText = Number(selectedYear).toLocaleString("bn-BD", { useGrouping: false });
      label = `বছরের ক্যাশব্যাক (${yrText})`;
    }

    return {
      periodCashback: earned,
      periodOrderCount: deliveredOrders.length,
      periodLabel: label,
    };
  }, [orders, filterType, selectedDate, selectedMonth, selectedYear]);

  return (
    <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl p-4 sm:p-5 text-white shadow-2xs relative overflow-hidden">
      {/* উপরের ফিল্টার বার: দিন | মাস | বছর */}
      <div className="flex items-center justify-between gap-1.5 mb-3 pb-2.5 border-b border-white/15">
        <div className="inline-flex rounded-lg bg-white/15 p-0.5 text-[10px] sm:text-[11px] font-bold">
          {[
            { id: "day", name: "দিন" },
            { id: "month", name: "মাস" },
            { id: "year", name: "বছর" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                filterType === tab.id
                  ? "bg-white text-emerald-800 shadow-2xs"
                  : "text-emerald-50 hover:bg-white/10"
              }`}
            >
              {tab.name}
            </button>
          ))}
        </div>

        {filterType === "day" && (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-[10px] sm:text-[11px] font-semibold text-emerald-950 bg-white/95 rounded-md px-1.5 py-0.5 outline-none cursor-pointer"
          />
        )}

        {filterType === "month" && (
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="text-[10px] sm:text-[11px] font-semibold text-emerald-950 bg-white/95 rounded-md px-1.5 py-0.5 outline-none cursor-pointer max-w-[115px]"
          />
        )}

        {filterType === "year" && (
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="text-[10px] sm:text-[11px] font-semibold text-emerald-950 bg-white/95 rounded-md px-1.5 py-0.5 outline-none cursor-pointer"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={String(yr)}>
                {yr.toLocaleString("bn-BD", { useGrouping: false })}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* মূল ব্যালেন্স অংশ */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] sm:text-xs font-semibold mb-1.5">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>কর্পোরেট ক্যাশব্যাক ওয়ালেট</span>
          </div>
          <p className="text-xs sm:text-sm text-emerald-100">ব্যবহারযোগ্য ব্যালেন্স</p>
          <p className="text-2xl sm:text-3xl font-extrabold mt-0.5">
            ৳{balance.toLocaleString("bn-BD")}
          </p>
        </div>

        <div className="p-2.5 sm:p-3 rounded-xl bg-white/15 shrink-0">
          <Gift className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300" />
        </div>
      </div>

      {/* নির্বাচিত দিন/মাস/বছরের ক্যাশব্যাক ও ব্যবহৃত ব্যালেন্স */}
      <div className="mt-4 pt-3 border-t border-white/15 grid grid-cols-2 gap-2 text-xs">
        <div>
          <p className="text-emerald-200 text-[11px] truncate">{periodLabel}</p>
          <p className="font-bold text-sm sm:text-base flex items-center gap-1 mt-0.5">
            <ArrowUpRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>৳{periodCashback.toLocaleString("bn-BD")}</span>
            <span className="text-[10px] font-normal text-emerald-200">
              ({periodOrderCount.toLocaleString("bn-BD")} টি)
            </span>
          </p>
        </div>

        <div>
          <p className="text-emerald-200 text-[11px]">অর্ডারে ব্যবহৃত</p>
          <p className="font-bold text-sm sm:text-base flex items-center gap-1 mt-0.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
            <span>৳{totalUsed.toLocaleString("bn-BD")}</span>
          </p>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-emerald-100/90 leading-relaxed">
        প্রতিটি ডেলিভারি হওয়া অর্ডারে প্ল্যাটফর্ম কমিশনের{" "}
        <span className="font-bold text-amber-300">
          {cashbackPercent.toLocaleString("bn-BD")}%
        </span>{" "}
        সরাসরি আপনার ওয়ালেটে জমা হয়।
      </p>
    </div>
  );
}
