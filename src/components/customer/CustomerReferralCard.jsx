"use client";
import { useState } from "react";
import { Copy, Check, Users, Award } from "lucide-react";

export default function CustomerReferralCard({ customer }) {
  const [copied, setCopied] = useState(false);

  if (!customer?.referralCode) return null;

  const rightCount = Number(customer.rightCount || 0);
  const leftCount = Number(customer.leftCount || 0);
  const totalRefEarned = Number(customer.totalReferralEarned || 0);

  // পরবর্তী মাইলস্টোন নির্ণয় (১০:১০, ২৫:২৫, ৫০:৫০)
  const nextTarget = rightCount < 10 || leftCount < 10 ? 10 : rightCount < 25 || leftCount < 25 ? 25 : 50;

    const handleCopyCode = () => {
    navigator.clipboard.writeText(customer.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };


  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-2xs space-y-4 print:hidden">
      {/* হেডার ও রেফার কোড কপি */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-gray-900">
              কর্পোরেট বাইনারি রেফারেল ও টিম
            </h3>
            <p className="text-xs text-gray-500">
              লিংক শেয়ার করুন—নতুন কাস্টমার অটো ডান ও বাম টিমে যুক্ত হবে
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 font-mono text-xs sm:text-sm font-bold text-emerald-800">
            {customer.referralCode}
          </span>
         <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "কপি হয়েছে!" : "কোড কপি"}</span>
          </button>
        </div>
      </div>

      {/* ডান-বাম কাউন্টার ও রেফারেল আয় কার্ড */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
          <p className="text-[11px] text-gray-500 font-medium">ডান টিম (Right)</p>
          <p className="text-base sm:text-lg font-extrabold text-gray-900 mt-0.5">
            {rightCount.toLocaleString("bn-BD")} জন
          </p>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
          <p className="text-[11px] text-gray-500 font-medium">বাম টিম (Left)</p>
          <p className="text-base sm:text-lg font-extrabold text-gray-900 mt-0.5">
            {leftCount.toLocaleString("bn-BD")} জন
          </p>
        </div>
        <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-100">
          <p className="text-[11px] text-emerald-700 font-medium">রেফারেল আয়</p>
          <p className="text-base sm:text-lg font-extrabold text-emerald-700 mt-0.5">
            ৳{totalRefEarned.toLocaleString("bn-BD")}
          </p>
        </div>
      </div>

      {/* পরবর্তী মাইলস্টোন টার্গেট */}
      <div className="flex items-center justify-between text-xs bg-amber-50/70 border border-amber-200/80 px-3 py-2 rounded-lg text-amber-900">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Award className="w-4 h-4 text-amber-600 shrink-0" />
          পরবর্তী মাইলস্টোন ({nextTarget}:{nextTarget} পেয়ার)
        </span>
        <span className="font-bold">
          ডানে {Math.min(rightCount, nextTarget)}/{nextTarget} • বামে {Math.min(leftCount, nextTarget)}/{nextTarget}
        </span>
      </div>
    </div>
  );
}
