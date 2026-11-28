"use client";

import { useState, useMemo } from "react";
import { X, Printer, FileText, Calendar } from "lucide-react";

export default function PurchaseReportModal({ isOpen, onClose, orders = [], customer }) {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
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

  const { filteredOrders, totalPurchase, totalCashback } = useMemo(() => {
    const list = orders.filter((o) => {
      if (o.status === "cancelled" || !o.createdAt) return false;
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
      (sum, o) => sum + Number(o.totalAmount ?? o.total_amount ?? 0),
      0
    );
    const cashbackSum = list.reduce(
      (sum, o) => sum + (o.status === "delivered" ? Number(o.cashbackAmount || 0) : 0),
      0
    );

    return {
      filteredOrders: list,
      totalPurchase: purchaseSum,
      totalCashback: cashbackSum,
    };
  }, [orders, filterType, selectedDate, selectedMonth, selectedYear]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-3xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-2 bg-gray-50/70">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-gray-900">
                ক্রয় ও ক্যাশব্যাক রিপোর্ট
              </h2>
              <p className="text-[11px] text-gray-500">
                কাস্টমার: {customer?.name || "কাস্টমার"} {customer?.phone ? `(${customer.phone})` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg bg-gray-100 p-1 text-xs font-bold">
            {[
              { id: "day", name: "দৈনিক (Day)" },
              { id: "month", name: "মাসিক (Month)" },
              { id: "year", name: "বাৎসরিক (Year)" },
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

        <div className="px-4 sm:px-6 py-3 grid grid-cols-3 gap-2.5 bg-emerald-50/40 border-b border-gray-100">
          <div className="bg-white p-2.5 rounded-xl border border-gray-200/80">
            <p className="text-[11px] text-gray-500">মোট অর্ডার</p>
            <p className="text-base sm:text-lg font-extrabold text-gray-900">
              {filteredOrders.length.toLocaleString("bn-BD")} টি
            </p>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-gray-200/80">
            <p className="text-[11px] text-gray-500">মোট ক্রয় মূল্য</p>
            <p className="text-base sm:text-lg font-extrabold text-purple-700">
              ৳{totalPurchase.toLocaleString("bn-BD")}
            </p>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-gray-200/80">
            <p className="text-[11px] text-gray-500">প্রাপ্ত ক্যাশব্যাক</p>
            <p className="text-base sm:text-lg font-extrabold text-emerald-700">
              ৳{totalCashback.toLocaleString("bn-BD")}
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {filteredOrders.length === 0 ? (
            <div className="text-center py-10 text-xs sm:text-sm text-gray-500">
              নির্বাচিত সময়ে কোনো অর্ডার পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto border border-gray-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                    <th className="py-2.5 px-3 font-semibold">তারিখ</th>
                    <th className="py-2.5 px-3 font-semibold">অর্ডার আইডি</th>
                    <th className="py-2.5 px-3 font-semibold">স্ট্যাটাস</th>
                    <th className="py-2.5 px-3 font-semibold text-right">ক্রয় মূল্য</th>
                    <th className="py-2.5 px-3 font-semibold text-right">ক্যাশব্যাক</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((o) => (
                    <tr key={o._id || o.orderId} className="hover:bg-gray-50/60">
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
                        ৳{Number(o.totalAmount ?? o.total_amount ?? 0).toLocaleString("bn-BD")}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600 text-right whitespace-nowrap">
                        +৳{Number(o.cashbackAmount || 0).toLocaleString("bn-BD")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
