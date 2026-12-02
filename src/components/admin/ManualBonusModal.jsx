"use client";
import { useState, useEffect } from "react";
import { X, PlusCircle, MinusCircle, History, Wallet } from "lucide-react";

export default function ManualBonusModal({ user, onClose, onSuccess }) {
  const [action, setAction] = useState("add");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadLogs = () => {
    if (!user?._id) return;
    fetch(`/api/admin/referral-bonus?userId=${user._id}`)
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []))
      .catch(() => setLogs([]));
  };

  useEffect(() => {
    loadLogs();
  }, [user?._id]);

  if (!user) return null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!amount || Number(amount) <= 0) return alert("সঠিক টাকার পরিমাণ দিন");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/referral-bonus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user._id, action, amount, note }),
      });
      const data = await res.json();
      if (data.success) {
        setAmount("");
        setNote("");
        loadLogs();
        onSuccess?.();
      } else {
        alert(data.error || "আপডেট ব্যর্থ হয়েছে");
      }
    } catch {
      alert("সার্ভার এরর হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-3">
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden text-xs">
        <div className="p-4 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-200" />
            <div>
              <h3 className="font-bold text-sm leading-tight">{user.name}</h3>
              <p className="text-[11px] text-emerald-100">{user.referralCode} • {user.phone}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-emerald-800/60 hover:bg-emerald-800 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-slate-200 bg-slate-50/50">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAction("add")} className={`py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 border transition ${action === "add" ? "bg-emerald-600 text-white border-emerald-600 shadow-sm" : "bg-white text-slate-600 border-slate-200"}`}>
              <PlusCircle className="w-3.5 h-3.5" /> বোনাস যোগ (+)
            </button>
            <button type="button" onClick={() => setAction("deduct")} className={`py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 border transition ${action === "deduct" ? "bg-rose-600 text-white border-rose-600 shadow-sm" : "bg-white text-slate-600 border-slate-200"}`}>
              <MinusCircle className="w-3.5 h-3.5" /> কর্তন (-)
            </button>
          </div>

          <div className="flex gap-2">
            <input type="number" min="1" placeholder="৳ টাকা" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-28 px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-600 font-bold text-slate-900" />
            <input type="text" placeholder="কারণ / নোট (যেমন: টার্গেট বোনাস)" value={note} onChange={(e) => setNote(e.target.value)} className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-600" />
          </div>

          <button type="button" onClick={handleSubmit} disabled={loading} className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold shadow-sm transition">
            {loading ? "প্রসেসিং..." : action === "add" ? "বোনাস যোগ করুন" : "টাকা কর্তন করুন"}
          </button>
        </div>

        <div className="p-4 max-h-52 overflow-y-auto space-y-2">
          <p className="font-bold text-slate-700 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-emerald-600" /> সাম্প্রতিক বোনাস ও অ্যাডজাস্টমেন্ট ইতিহাস
          </p>
          {!logs.length ? (
            <p className="text-slate-400 text-center py-4 bg-slate-50 rounded-lg border border-dashed border-slate-200">কোনো ইতিহাস পাওয়া যায়নি</p>
          ) : (
            logs.map((l) => (
              <div key={l._id} className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg border border-slate-100">
                <div>
                  <p className="font-semibold text-slate-800">{l.note}</p>
                  <p className="text-[10px] text-slate-400">{new Date(l.createdAt).toLocaleDateString("bn-BD")}</p>
                </div>
                <span className={`font-extrabold text-xs ${l.type === "manual_deduct" ? "text-rose-600" : "text-emerald-600"}`}>
                  {l.type === "manual_deduct" ? "-" : "+"}৳{Number(l.amount).toLocaleString("bn-BD")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
