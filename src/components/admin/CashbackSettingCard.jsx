"use client";

import { useState } from "react";
import { Gift, Save, Loader2, CheckCircle2, Calculator } from "lucide-react";

export default function CashbackSettingCard({ initialSettings }) {
  const [enabled, setEnabled] = useState(
    initialSettings?.isCashbackEnabled ?? true
  );
  const [percent, setPercent] = useState(
    initialSettings?.customerCashbackSharePercent ?? 20
  );
  const [sampleOrderAmount, setSampleOrderAmount] = useState(1000);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  // লাইভ হিসাব (ডিফল্ট ৫% প্ল্যাটফর্ম কমিশনের ওপর ভিত্তি করে)
  const platformCommissionRate = 5;
  const numericAmount = Math.max(0, Number(sampleOrderAmount || 0));
  const numericPercent = enabled
    ? Math.min(100, Math.max(0, Number(percent || 0)))
    : 0;

  const totalPlatformCommission = (numericAmount * platformCommissionRate) / 100;
  const customerCashback =
    Math.round(((totalPlatformCommission * numericPercent) / 100) * 100) / 100;
  const platformNetProfit =
    Math.round((totalPlatformCommission - customerCashback) * 100) / 100;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");

    try {
      const res = await fetch("/api/admin/cashback-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isCashbackEnabled: enabled,
          customerCashbackSharePercent: Number(percent),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSavedMsg("সংরক্ষিত হয়েছে!");
        setTimeout(() => setSavedMsg(""), 2500);
      } else {
        alert(data.message || "আপডেট ব্যর্থ হয়েছে");
      }
    } catch {
      alert("সার্ভার এরর");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* মূল কন্ট্রোল কার্ড */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl shadow-sm border border-emerald-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-gray-900">
                রেজিস্টার্ড কাস্টমার ক্যাশব্যাক কন্ট্রোল
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  enabled
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {enabled ? "চালু (ON)" : "বন্ধ (OFF)"}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              প্রতিটি ডেলিভারি হওয়া অর্ডারে প্ল্যাটফর্ম কমিশনের কত % কাস্টমার ওয়ালেটে যাবে
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>সক্রিয়</span>
          </label>

          <div className="inline-flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1">
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              disabled={!enabled}
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              className="w-12 text-xs sm:text-sm font-bold text-gray-900 bg-transparent outline-none text-right disabled:opacity-50"
            />
            <span className="text-xs font-bold text-gray-500">%</span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedMsg ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{savedMsg || "সেভ"}</span>
          </button>
        </div>
      </form>

      {/* লাইভ ক্যাশব্যাক ক্যালকুলেটর প্রিভিউ */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-600" />
            <h4 className="text-xs sm:text-sm font-bold text-gray-800">
              লাইভ ক্যাশব্যাক ক্যালকুলেটর প্রিভিউ
            </h4>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500">নমুনা অর্ডার মূল্য:</span>
            <div className="inline-flex items-center gap-1 bg-gray-50 border border-gray-300 rounded-lg px-2 py-1">
              <span className="font-bold text-gray-600">৳</span>
              <input
                type="number"
                min="0"
                step="100"
                value={sampleOrderAmount}
                onChange={(e) => setSampleOrderAmount(e.target.value)}
                className="w-20 font-bold text-gray-900 bg-transparent outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
            <p className="text-[11px] text-gray-500">
              প্ল্যাটফর্মের মোট কমিশন ({platformCommissionRate}%)
            </p>
            <p className="text-base sm:text-lg font-extrabold text-gray-900 mt-0.5">
              ৳{totalPlatformCommission.toLocaleString("bn-BD")}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-[11px] text-emerald-700 font-medium">
              কাস্টমার ক্যাশব্যাক পাবে ({numericPercent}%)
            </p>
            <p className="text-base sm:text-lg font-extrabold text-emerald-700 mt-0.5">
              +৳{customerCashback.toLocaleString("bn-BD")}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-600 font-medium">
              প্ল্যাটফর্মের নিট আয় থাকবে
            </p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
              ৳{platformNetProfit.toLocaleString("bn-BD")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
