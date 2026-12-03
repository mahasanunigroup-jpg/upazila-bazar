"use client";
import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import { GitBranch, Eye, Search, Filter, RotateCcw, MapPin, Lock, Unlock, Crown, Trophy, Medal, Star, Download, ChevronLeft, ChevronRight } from "lucide-react";
import ManualBonusModal from "./ManualBonusModal";
import SponsorTransferModal from "./SponsorTransferModal";

const TIERS = [
  { cls: "bg-sky-100 text-sky-900 border-sky-300", Icon: Star },
  { cls: "bg-orange-200 text-orange-950 border-orange-400", Icon: Medal },
  { cls: "bg-slate-200 text-slate-900 border-slate-400", Icon: Trophy },
  { cls: "bg-yellow-200 text-yellow-950 border-yellow-500", Icon: Crown },
];

const getBadge = (r, ms = []) => {
  const p = Math.min(r.rightCount || 0, r.leftCount || 0);
  const s = [...ms].filter((m) => m.pairCount > 0).sort((a, b) => a.pairCount - b.pairCount);
  const i = s.map((m) => p >= m.pairCount).lastIndexOf(true);
  if (i < 0) return null;
  const t = s[i].title || "";
  return { label: t, ...(/গোল্ড|gold/i.test(t) ? TIERS[3] : /সিলভার|silver/i.test(t) ? TIERS[2] : /ব্রোঞ্জ|bronze/i.test(t) ? TIERS[1] : TIERS[Math.min(i, 3)]) };
};

export default function ReferralMemberTable({
  isSuperAdmin, referrers = [], milestones = [], searchQuery, setSearchQuery,
  divisions = [], districts = [], upazilas = [], unions = [],
  selectedDivision, setSelectedDivision, selectedDistrict, setSelectedDistrict,
  selectedUpazila, setSelectedUpazila, selectedUnion, setSelectedUnion,
  onResetFilters, treeLoading, onInspectTree, onToggleFreeze, freezingUserId, selectedUserId,
}) {
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("earning");
  const [bonusUser, setBonusUser] = useState(null);
  const [transferUser, setTransferUser] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const hasFilter = Boolean(selectedDivision || selectedDistrict || selectedUpazila || selectedUnion || searchQuery.trim());
  const showTable = !isSuperAdmin || hasFilter;
  const getEarn = (r) => r.totalReferralEarned ?? r.walletBalance ?? 0;

  const list = referrers
    .filter((r) => (status === "frozen" ? r.isReferralFrozen : status === "active" ? !r.isReferralFrozen : status === "achievers" ? Boolean(getBadge(r, milestones)) : true))
    .sort((a, b) => (sortBy === "earning" ? getEarn(b) - getEarn(a) : sortBy === "team" ? (b.rightCount || 0) + (b.leftCount || 0) - ((a.rightCount || 0) + (a.leftCount || 0)) : new Date(b.createdAt) - new Date(a.createdAt)));

  useEffect(() => setPage(1), [status, sortBy, searchQuery, selectedDivision, selectedDistrict, selectedUpazila, selectedUnion, perPage]);
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const items = list.slice((page - 1) * perPage, page * perPage);

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(list.map((r) => ({ "নাম": r.name || "", "কোড": r.referralCode || "", "ফোন": r.phone || "", "এলাকা": [r.union, r.upazila, r.district].filter(Boolean).join(", "), "ডান": r.rightCount || 0, "বাম": r.leftCount || 0, "আয় (৳)": getEarn(r), "স্ট্যাটাস": r.isReferralFrozen ? "লকড" : "সক্রিয়" })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Referrals");
    XLSX.writeFile(wb, `referrals-${selectedUnion || selectedUpazila || selectedDistrict || "all"}.xlsx`);
  };
  return (
    <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-emerald-600" /> সদস্যদের রেফারেল তালিকা ({list.length})
            </h2>
            <p className="text-[11px] text-slate-500">{isSuperAdmin ? "এলাকা বা নাম দিয়ে খুঁজুন" : "আপনার এলাকার সদস্য তালিকা"}</p>
          </div>
          {showTable && list.length > 0 && (
            <button type="button" onClick={() => setShowReport(true)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 text-white shrink-0 cursor-pointer">
              <Eye className="w-3.5 h-3.5" /> রিপোর্ট
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="flex-1 sm:flex-initial px-2 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg">
            <option value="all">সব সদস্য</option>
            <option value="achievers">🏆 মাইলস্টোন জয়ী</option>
            <option value="active">সক্রিয়</option>
            <option value="frozen">লকড</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="flex-1 sm:flex-initial px-2 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg">
            <option value="earning">সর্বোচ্চ আয়</option>
            <option value="team">সর্বোচ্চ সদস্য</option>
            <option value="latest">সর্বশেষ যোগদান</option>
          </select>
          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="নাম, কোড বা ফোন..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-2 py-1.5 text-xs border border-slate-200 rounded-lg focus:border-emerald-600 outline-none" />
          </div>
        </div>
      </div>

      {isSuperAdmin && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200">
          <div className="relative col-span-2 md:col-span-1">
            <Filter className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select value={selectedDivision} onChange={(e) => { setSelectedDivision(e.target.value); setSelectedDistrict(""); setSelectedUpazila(""); setSelectedUnion(""); }} className="w-full pl-6 pr-1.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md">
              <option value="">বিভাগ</option>
              <option value="ALL">সব বিভাগ</option>
              {divisions.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          {[
            [selectedDistrict, (v) => { setSelectedDistrict(v); setSelectedUpazila(""); setSelectedUnion(""); }, `জেলা (${districts.length})`, districts],
            [selectedUpazila, (v) => { setSelectedUpazila(v); setSelectedUnion(""); }, `উপজেলা (${upazilas.length})`, upazilas],
            [selectedUnion, setSelectedUnion, `ইউনিয়ন (${unions.length})`, unions],
          ].map(([val, onChange, label, opts]) => (
            <select key={label} value={val} onChange={(e) => onChange(e.target.value)} className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md">
              <option value="">{label}</option>
              {opts.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ))}
          <button type="button" onClick={onResetFilters} disabled={!hasFilter} className="col-span-2 md:col-span-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded-md border border-slate-200 bg-white disabled:opacity-40 text-slate-700 cursor-pointer">
            <RotateCcw className="w-3 h-3" /> রিসেট
          </button>
        </div>
      )}

      {!showTable ? (
        <div className="py-6 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
          <MapPin className="w-5 h-5 text-emerald-600 mx-auto mb-1 opacity-80" />
          <p className="text-xs font-semibold text-slate-600">তালিকা দেখতে যেকোনো এলাকা সিলেক্ট করুন</p>
        </div>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400 border border-dashed rounded-lg">কোনো সদস্য পাওয়া যায়নি</p>
      ) : (
        <div className="space-y-3">
          {/* মোবাইল স্লিম কার্ড */}
          <div className="space-y-2 md:hidden">
            {items.map((r, i) => {
              const b = getBadge(r, milestones);
              const rank = (page - 1) * perPage + i + 1;
              return (
                <div key={r._id} className={`p-2.5 rounded-xl border transition ${selectedUserId === r._id ? "border-emerald-500 bg-emerald-50/30" : "border-slate-200 bg-white"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {rank <= 3 && <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">#{rank}</span>}
                        <span className="font-bold text-xs text-slate-900 truncate">{r.name}</span>
                        {b && <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] font-bold ${b.cls}`}><b.Icon className="w-2.5 h-2.5" />{b.label}</span>}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">{r.referralCode || "—"} • {r.phone}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-extrabold text-xs text-emerald-700">৳{Number(getEarn(r)).toLocaleString("bn-BD")}</p>
                      <p className="text-[10px] text-slate-500">ডান {r.rightCount || 0} : বাম {r.leftCount || 0}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mt-2 pt-2 border-t border-slate-100 text-[11px] font-bold">
                    <button type="button" onClick={() => setBonusUser(r)} className="py-1 rounded bg-cyan-50 text-cyan-700 border border-cyan-200/80 cursor-pointer">৳ বোনাস</button>
                    <button type="button" onClick={() => setTransferUser(r)} className="py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 cursor-pointer">ট্রান্সফার</button>
                    <button type="button" disabled={freezingUserId === r._id} onClick={() => onToggleFreeze(r._id, !r.isReferralFrozen)} className={`py-1 rounded border inline-flex items-center justify-center gap-0.5 cursor-pointer ${r.isReferralFrozen ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-rose-50 text-rose-600 border-rose-200/80"}`}>
                      {r.isReferralFrozen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}{r.isReferralFrozen ? "আনলক" : "লক"}
                    </button>
                    <button type="button" disabled={treeLoading} onClick={() => onInspectTree(r._id)} className="py-1 rounded bg-emerald-600 text-white inline-flex items-center justify-center gap-0.5 cursor-pointer">
                      <Eye className="w-3 h-3" /> ট্রি
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {/* ডেস্কটপ টেবিল */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b text-slate-600">
                  {["সদস্য ও ব্যাজ", "এলাকা", "টিম (ডান:বাম)", "মোট আয়", "অ্যাকশন"].map((h, idx) => (
                    <th key={h} className={`py-2.5 px-3 ${idx === 4 ? "text-right" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((r, i) => {
                  const b = getBadge(r, milestones);
                  const rank = (page - 1) * perPage + i + 1;
                  return (
                    <tr key={r._id} className={selectedUserId === r._id ? "bg-emerald-50/40" : "hover:bg-slate-50"}>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {rank <= 3 && <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">#{rank}</span>}
                          <span className="font-bold text-slate-900">{r.name}</span>
                          {b && <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] font-bold ${b.cls}`}><b.Icon className="w-2.5 h-2.5" />{b.label}</span>}
                        </div>
                        <p className="text-[11px] text-slate-500">{r.referralCode || "—"} • {r.phone}</p>
                      </td>
                      <td className="py-2 px-3 text-slate-600">{[r.union, r.upazila, r.district].filter(Boolean).join(", ") || "—"}</td>
                      <td className="py-2 px-3 font-semibold">ডান {r.rightCount || 0} : বাম {r.leftCount || 0}</td>
                      <td className="py-2 px-3 font-bold text-emerald-700">৳{Number(getEarn(r)).toLocaleString("bn-BD")}</td>
                      <td className="py-2 px-3 text-right whitespace-nowrap space-x-1">
                        <button type="button" onClick={() => setBonusUser(r)} className="px-2 py-1 rounded bg-cyan-50 text-cyan-700 border border-cyan-200 font-bold cursor-pointer">৳ বোনাস</button>
                        <button type="button" onClick={() => setTransferUser(r)} className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold cursor-pointer">ট্রান্সফার</button>
                        <button type="button" disabled={freezingUserId === r._id} onClick={() => onToggleFreeze(r._id, !r.isReferralFrozen)} className="px-2 py-1 rounded bg-rose-50 text-rose-600 border border-rose-200 font-bold cursor-pointer">{r.isReferralFrozen ? "আনলক" : "লক"}</button>
                        <button type="button" onClick={() => onInspectTree(r._id)} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer">ট্রি</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {list.length > 10 && (
            <div className="pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-500">
                <span>পেজ <strong className="text-slate-800">{page}</strong> / {totalPages}</span>
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-md font-semibold">
                  {[10, 20, 50].map((n) => <option key={n} value={n}>{n} জন</option>)}
                </select>
              </div>
              {totalPages > 1 && (
                <div className="inline-flex gap-1.5">
                  <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-2.5 py-1 rounded-lg border bg-white disabled:opacity-40 font-bold inline-flex items-center gap-1 cursor-pointer"><ChevronLeft className="w-3.5 h-3.5" /> আগের</button>
                  <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-2.5 py-1 rounded-lg border bg-white disabled:opacity-40 font-bold inline-flex items-center gap-1 cursor-pointer">পরের <ChevronRight className="w-3.5 h-3.5" /></button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-white w-full max-w-4xl max-h-[88vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden text-xs">
            <div className="p-3 bg-emerald-700 text-white flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm">🛒 রেফারেল রিপোর্ট ({list.length} জন)</h3>
              <div className="inline-flex items-center gap-1.5">
                <button type="button" onClick={exportExcel} className="px-2.5 py-1 rounded-lg bg-white text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"><Download className="w-3.5 h-3.5" /> Excel</button>
                <button type="button" onClick={() => window.print()} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[11px] cursor-pointer">🖨️ প্রিন্ট</button>
                <button type="button" onClick={() => setShowReport(false)} className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white font-bold text-[11px] cursor-pointer">✕ বন্ধ</button>
              </div>
            </div>
            <div className="overflow-auto p-3">
              <table className="w-full text-left border-collapse border border-slate-200 whitespace-nowrap">
                <thead className="bg-slate-100"><tr>{["#", "নাম", "কোড", "ফোন", "এলাকা", "ডান", "বাম", "আয় (৳)", "স্ট্যাটাস"].map((h) => <th key={h} className="border border-slate-200 px-2 py-1.5">{h}</th>)}</tr></thead>
                <tbody>
                  {list.map((r, i) => (
                    <tr key={r._id}>
                      <td className="border border-slate-200 px-2 py-1">{i + 1}</td>
                      <td className="border border-slate-200 px-2 py-1 font-bold">{r.name}</td>
                      <td className="border border-slate-200 px-2 py-1">{r.referralCode}</td>
                      <td className="border border-slate-200 px-2 py-1">{r.phone}</td>
                      <td className="border border-slate-200 px-2 py-1">{[r.union, r.upazila, r.district].filter(Boolean).join(", ") || "—"}</td>
                      <td className="border border-slate-200 px-2 py-1 text-center">{r.rightCount || 0}</td>
                      <td className="border border-slate-200 px-2 py-1 text-center">{r.leftCount || 0}</td>
                      <td className="border border-slate-200 px-2 py-1 text-right font-bold text-emerald-700">৳{getEarn(r).toLocaleString("bn-BD")}</td>
                      <td className="border border-slate-200 px-2 py-1">{r.isReferralFrozen ? "লকড" : "সক্রিয়"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ManualBonusModal user={bonusUser} onClose={() => setBonusUser(null)} />
      <SponsorTransferModal user={transferUser} onClose={() => setTransferUser(null)} />
    </div>
  );
}
