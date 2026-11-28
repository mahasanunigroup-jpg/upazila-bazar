"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ShoppingBag, Clock, CheckCircle2, Wallet, FileText } from "lucide-react";

export default function CustomerStats({ stats, orders = [] }) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentYearStr = String(now.getFullYear());

  const [filterType, setFilterType] = useState("month");
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [selectedYear, setSelectedYear] = useState(currentYearStr);

  const availableYears = useMemo(() => {
    const years = new Set([now.getFullYear()]);
    orders.forEach((o) => {
      if (o.createdAt) years.add(new Date(o.createdAt).getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [orders]);

  const { filteredExpense, filteredCount, periodLabel } = useMemo(() => {
    if (!orders || orders.length === 0) {
      const monthName = now.toLocaleDateString("bn-BD", { month: "long" });
      return {
        filteredExpense: stats?.monthlyExpense || 0,
        filteredCount: stats?.totalOrders || 0,
        periodLabel: `চলতি মাসের খরচ (${monthName})`,
      };
    }

    const periodOrders = orders.filter((o) => {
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

    const total = periodOrders.reduce(
      (sum, o) => sum + (o.status === "cancelled" ? 0 : Number(o.totalAmount ?? o.total_amount ?? 0)),
      0
    );

    let label = "";
    if (filterType === "day") {
      const formattedDay = new Date(selectedDate).toLocaleDateString("bn-BD", {
        day: "numeric",
        month: "short",
      });
      label = `দিনের ক্রয় (${formattedDay})`;
    } else if (filterType === "month") {
      const [y, m] = selectedMonth.split("-");
      const formattedMonth = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("bn-BD", {
        month: "long",
      });
      label = `মাসের ক্রয় (${formattedMonth})`;
    } else {
      const bnYear = Number(selectedYear).toLocaleString("bn-BD", { useGrouping: false });
      label = `বছরের ক্রয় (${bnYear})`;
    }

    return {
      filteredExpense: total,
      filteredCount: periodOrders.length,
      periodLabel: label,
    };
  }, [orders, filterType, selectedDate, selectedMonth, selectedYear, stats]);

  const otherCards = [
    {
      label: "মোট অর্ডার",
      value: stats?.totalOrders || 0,
      icon: ShoppingBag,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "চলমান অর্ডার",
      value: stats?.pendingOrders || 0,
      icon: Clock,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "সম্পন্ন ডেলিভারি",
      value: stats?.deliveredOrders || 0,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-purple-200 bg-purple-50/20 shadow-2xs flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-1">
          <div className="inline-flex rounded-lg bg-purple-100/70 p-0.5 text-[10px] sm:text-[11px] font-bold">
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
                    ? "bg-purple-600 text-white shadow-2xs"
                    : "text-purple-800 hover:bg-purple-200/60"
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
              className="text-[10px] sm:text-[11px] font-semibold text-purple-900 bg-white border border-purple-200 rounded-md px-1.5 py-0.5 outline-none cursor-pointer"
            />
          )}
          {filterType === "month" && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-[10px] sm:text-[11px] font-semibold text-purple-900 bg-white border border-purple-200 rounded-md px-1.5 py-0.5 outline-none cursor-pointer max-w-[115px]"
            />
          )}
          {filterType === "year" && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="text-[10px] sm:text-[11px] font-semibold text-purple-900 bg-white border border-purple-200 rounded-md px-1.5 py-0.5 outline-none cursor-pointer"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr.toLocaleString("bn-BD", { useGrouping: false })}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="p-3 rounded-xl shrink-0 text-purple-600 bg-purple-50">
            <Wallet className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">
              {periodLabel}
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-xl sm:text-2xl font-bold text-gray-900">
                ৳{filteredExpense.toLocaleString("bn-BD")}
              </p>
              <span className="text-[10px] sm:text-xs font-semibold text-purple-700 bg-purple-100/80 px-1.5 py-0.5 rounded">
                {filteredCount.toLocaleString("bn-BD")} টি
              </span>
            </div>
          </div>
        </div>

        <Link
          href="/customer/wallet"
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold transition"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>বিস্তারিত রিপোর্ট দেখুন</span>
        </Link>
      </div>

      {otherCards.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3.5 sm:gap-4"
          >
            <div className={`p-3 rounded-xl shrink-0 ${item.color}`}>
              <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium text-gray-500">
                {item.label}
              </p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-0.5">
                {item.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
