"use client";
import { useState } from "react";
import { X, ArrowRightLeft, AlertTriangle } from "lucide-react";

export default function SponsorTransferModal({ user, onClose, onSuccess }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const handleTransfer = async () => {
    if (!code.trim()) return alert("নতুন স্পন্সরের রেফারেল কোড লিখুন");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/referral-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user._id, newSponsorCode: code }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setCode("");
        onSuccess?.();
        onClose();
      } else alert(data.error || "ট্রান্সফার ব্যর্থ হয়েছে");
    } catch {
      alert("সার্ভার এরর হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3">
      <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl overflow-hidden text-xs">
        <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="font-bold text-sm">স্পন্সর ও চেইন ট্রান্সফার</h3>
              <p className="text-[11px] text-slate-300">{user.name} ({user.referralCode})</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-4 space-y-3">
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>নতুন স্পন্সরের রেফারেল কোড দিলে সদস্যটি স্বয়ংক্রিয়ভাবে তার ডান/বাম চেইনে যুক্ত হবে।</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">নতুন স্পন্সরের রেফারেল কোড</label>
            <input
              type="text"
              placeholder="যেমন: UB101"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold uppercase outline-none focus:border-emerald-600"
            />
          </div>

          <button
            type="button"
            onClick={handleTransfer}
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold transition"
          >
            {loading ? "ট্রান্সফার হচ্ছে..." : "স্পন্সর পরিবর্তন নিশ্চিত করুন"}
          </button>
        </div>
      </div>
    </div>
  );
}
