"use client";
import { useState, useMemo } from "react";
import { ShieldAlert, Search, Filter, UserCheck, X, Calendar, AlertTriangle, Eye } from "lucide-react";

const BADGES = {
  ROLE_CHANGE: ["রোল পরিবর্তন", "bg-purple-100 text-purple-800 border-purple-200"],
  PRODUCT_DELETE: ["পণ্য ডিলিট", "bg-red-100 text-red-800 border-red-200"],
  PRODUCT_APPROVE: ["পণ্য অনুমোদন", "bg-green-100 text-green-800 border-green-200"],
  RIDER_ASSIGN: ["রাইডার অ্যাসাইন", "bg-blue-100 text-blue-800 border-blue-200"],
  ORDER_STATUS: ["অর্ডার স্ট্যাটাস", "bg-amber-100 text-amber-800 border-amber-200"],
  USER_BAN: ["ইউজার ব্লক/আনব্লক", "bg-rose-100 text-rose-800 border-rose-200"],
  FINANCE_ENTRY: ["আয়-ব্যয় হিসাব", "bg-emerald-100 text-emerald-800 border-emerald-200"],
  OTHER: ["অন্যান্য কার্যক্রম", "bg-gray-100 text-gray-800 border-gray-200"],
};

export default function AuditLogsView({ initialLogs = [] }) {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("ALL");
  const [modalAdmin, setModalAdmin] = useState(null);
  const [dateFilter, setDateFilter] = useState("all");
  const [openDrop, setOpenDrop] = useState(false)

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialLogs.filter(
      (l) => (action === "ALL" || l.actionType === action) &&
        (!q || [l.actorName, l.description, l.actorLocation, l.targetId].some((v) => v?.toLowerCase().includes(q)))
    );
  }, [initialLogs, search, action]);

  const admins = useMemo(() => {
    const map = new Map();
    filtered.forEach((l) => {
      const k = l.actorId || l.actorName;
      map.has(k) ? map.get(k).total++ : map.set(k, { ...l, total: 1 });
    });
    return [...map.values()];
  }, [filtered]);

  const modalLogs = useMemo(() => {
    if (!modalAdmin) return [];
    const now = new Date();
    return initialLogs.filter((l) => {
      if ((modalAdmin.actorId ? l.actorId !== modalAdmin.actorId : l.actorName !== modalAdmin.actorName)) return false;
      const d = new Date(l.createdAt);
      if (dateFilter === "today") return d.toDateString() === now.toDateString();
      if (dateFilter === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      if (dateFilter === "year") return d.getFullYear() === now.getFullYear();
      return true;
    });
  }, [initialLogs, modalAdmin, dateFilter]);

  const openModal = (g) => { setModalAdmin(g); setDateFilter("all"); };
  return (
    <div className="space-y-6">
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xs border border-gray-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-emerald-600 shrink-0" /> সিস্টেম অ্যাক্টিভিটি ও অডিট লগ
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">যেকোনো অ্যাডমিনের পাশের সংখ্যায় ক্লিক করে তার দিন, মাস ও বছরের সব রেকর্ড দেখুন</p>
          </div>
          <div className="flex items-center gap-2 self-start">
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold px-3 py-2 rounded-xl">অ্যাডমিন: {admins.length} জন</span>
            <span className="bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl">মোট রেকর্ড: {filtered.length} টি</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-gray-100">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="অ্যাডমিনের নাম, এলাকা, অর্ডার আইডি বা বিবরণ দিয়ে খুঁজুন..." className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600" />
          </div>
                    <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDrop(!openDrop)}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm font-semibold text-gray-800 border border-gray-300 rounded-xl bg-white hover:border-emerald-600 flex items-center justify-between cursor-pointer"
            >
              <Filter className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <span className="truncate">
                {action === "ALL" ? "সকল অ্যাক্টিভিটি" : BADGES[action]?.[0]}
              </span>
              <span className="text-[10px] text-gray-400">▼</span>
            </button>

            {openDrop && (
              <div className="absolute right-0 mt-1.5 w-full bg-white border border-gray-200 rounded-xl shadow-lg z-30 py-1 text-xs sm:text-sm overflow-hidden">
                {[["ALL", "সকল অ্যাক্টিভিটি"], ...Object.entries(BADGES).map(([k, [lbl]]) => [k, lbl])].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => { setAction(k); setOpenDrop(false); }}
                    className={`w-full text-left px-3.5 py-2 hover:bg-emerald-50 transition cursor-pointer ${
                      action === k ? "bg-emerald-600 text-white font-bold hover:bg-emerald-600" : "text-gray-700"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {admins.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl text-center border border-gray-200 text-gray-500 text-sm">কোনো অডিট লগ রেকর্ড পাওয়া যায়নি।</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 lg:hidden">
            {admins.map((g) => {
              const [lbl, cls] = BADGES[g.actionType] || BADGES.OTHER;
              return (
                <div key={g.actorId || g.actorName} className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-gray-900 text-sm flex items-center gap-1.5"><UserCheck className="w-4 h-4 text-emerald-600" />{g.actorName}</span>
                    <button type="button" onClick={() => openModal(g)} className="bg-red-100 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 px-3 py-1 rounded-full font-extrabold inline-flex items-center gap-1 cursor-pointer">
                      <AlertTriangle className="w-3 h-3" /> {g.total} টি
                    </button>
                  </div>
                  <p className="text-emerald-700 font-medium">{g.actorRole} • {g.actorLocation}</p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls}`}>{lbl}</span>
                    <span className="text-gray-700 font-medium">{g.description}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-gray-100">
                    <span className="text-gray-400">{new Date(g.createdAt).toLocaleString("bn-BD", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                    <button type="button" onClick={() => openModal(g)} className="bg-slate-800 text-white px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"><Eye className="w-3 h-3" /> সব দেখুন</button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden lg:block bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b text-xs text-gray-600">
                  {["সর্বশেষ সময়", "অ্যাডমিন ও এলাকা", "মোট কার্যক্রম", "সর্বশেষ বিবরণ", "বিস্তারিত"].map((h, idx) => (
                    <th key={h} className={`p-4 ${idx === 2 ? "text-center" : idx === 4 ? "text-right" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {admins.map((g) => {
                  const [lbl, cls] = BADGES[g.actionType] || BADGES.OTHER;
                  return (
                    <tr key={g.actorId || g.actorName} className="hover:bg-gray-50/70">
                      <td className="p-4 text-xs text-gray-600 whitespace-nowrap">{new Date(g.createdAt).toLocaleString("bn-BD", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                      <td className="p-4"><p className="font-bold text-gray-800 text-base">{g.actorName}</p><p className="text-xs text-emerald-700 font-medium mt-0.5">{g.actorRole} • {g.actorLocation}</p></td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <button type="button" onClick={() => openModal(g)} className="bg-red-100 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                          <AlertTriangle className="w-3.5 h-3.5" /> {g.total} টি
                        </button>
                      </td>
                      <td className="p-4"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${cls}`}>{lbl}</span><p className="text-gray-700 font-medium text-xs mt-1">{g.description}</p></td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <button type="button" onClick={() => openModal(g)} className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"><Eye className="w-3.5 h-3.5" /> সব দেখুন</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {modalAdmin && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-emerald-400">🕵️ {modalAdmin.actorName}-এর সম্পূর্ণ রিপোর্ট</h3>
                <p className="text-xs text-slate-300 mt-0.5">রোল: {modalAdmin.actorRole} • এলাকা: {modalAdmin.actorLocation}</p>
              </div>
              <button type="button" onClick={() => setModalAdmin(null)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600 text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-3 sm:p-4 bg-gray-50 border-b flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-500 mr-1 hidden sm:inline" />
                {[["today", "আজ (Day)"], ["month", "এই মাস (Month)"], ["year", "এই বছর (Year)"], ["all", "সর্বমোট (All)"]].map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setDateFilter(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${dateFilter === k ? "bg-emerald-600 text-white shadow-xs" : "bg-white text-gray-600 border border-gray-200"}`}>{lbl}</button>
                ))}
              </div>
              <span className="bg-red-100 text-red-800 text-xs font-extrabold px-3 py-1 rounded-full">পাওয়া গেছে: {modalLogs.length} টি</span>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {modalLogs.length === 0 ? (
                <p className="text-center py-8 text-sm text-gray-500">নির্বাচিত সময়সীমায় এই অ্যাডমিনের কোনো রেকর্ড নেই।</p>
              ) : (
                modalLogs.map((item) => {
                  const [lbl, cls] = BADGES[item.actionType] || BADGES.OTHER;
                  return (
                    <div key={item._id} className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 space-y-1.5 text-xs sm:text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${cls}`}>{lbl}</span>
                        <span className="text-xs text-gray-500">{new Date(item.createdAt).toLocaleString("bn-BD")}</span>
                      </div>
                      <p className="font-semibold text-gray-800">{item.description}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
