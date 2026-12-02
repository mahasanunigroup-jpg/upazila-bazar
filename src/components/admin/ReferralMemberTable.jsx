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
    <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-emerald-600" /> সদস্যদের রেফারেল তালিকা ({list.length})
            </h2>
            <p className="text-[11px] text-slate-500">{isSuperAdmin ? "এলাকা বা নাম দিয়ে খুঁজুন ও রিপোর্ট দেখুন" : "আপনার এলাকার সদস্য তালিকা"}</p>
          </div>
          {showTable && list.length > 0 && (
            <button type="button" onClick={() => setShowReport(true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap shrink-0">
              <Eye className="w-3.5 h-3.5" /> রিপোর্ট দেখুন
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="flex-1 sm:flex-initial px-2 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none">
            <option value="all">সব সদস্য</option>
            <option value="achievers">🏆 মাইলস্টোন জয়ী</option>
            <option value="active">সক্রিয়</option>
            <option value="frozen">লকড</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="flex-1 sm:flex-initial px-2 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none">
            <option value="earning">সর্বোচ্চ আয়</option>
            <option value="team">সর্বোচ্চ সদস্য</option>
            <option value="latest">সর্বশেষ যোগদান</option>
          </select>
          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="নাম, কোড বা ফোন..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-emerald-600" />
          </div>
        </div>
      </div>

      {isSuperAdmin && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
          <div className="relative col-span-2 md:col-span-1">
            <Filter className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select value={selectedDivision} onChange={(e) => { setSelectedDivision(e.target.value); setSelectedDistrict(""); setSelectedUpazila(""); setSelectedUnion(""); }} className="w-full pl-7 pr-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md outline-none">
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
            <select key={label} value={val} onChange={(e) => onChange(e.target.value)} className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md outline-none">
              <option value="">{label}</option>
              {opts.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ))}
          <button type="button" onClick={onResetFilters} disabled={!hasFilter} className="col-span-2 md:col-span-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700">
            <RotateCcw className="w-3 h-3" /> রিসেট
          </button>
        </div>
      )}
      {!showTable ? (
        <div className="py-6 px-3 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
          <MapPin className="w-5 h-5 text-emerald-600 mx-auto mb-1 opacity-80" />
          <p className="text-xs font-semibold text-slate-600">তালিকা দেখতে যেকোনো এলাকা সিলেক্ট করুন</p>
        </div>
      ) : !list.length ? (
        <p className="py-6 text-center text-xs text-slate-400">কোনো সদস্য পাওয়া যায়নি।</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs block md:table">
            <thead className="hidden md:table-header-group">
              <tr className="border-y border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">সদস্য ও র‍্যাংক</th>
                <th className="py-2.5 px-2 font-semibold">এলাকা</th>
                <th className="py-2.5 px-2 font-semibold text-center whitespace-nowrap">ডান : বাম</th>
                <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">আয়</th>
                <th className="py-2.5 px-3 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group divide-y divide-slate-100 border-t md:border-t-0 border-slate-200">
              {items.map((r, i) => {
                const idx = (page - 1) * perPage + i, frozen = Boolean(r.isReferralFrozen), busy = freezingUserId === r._id, sel = selectedUserId === r._id;
                const badge = getBadge(r, milestones), BadgeIcon = badge?.Icon, earn = getEarn(r);
                return (
                  <tr key={r._id} className={`block md:table-row py-3 md:py-0 transition ${sel ? "bg-emerald-50/90" : frozen ? "bg-rose-50/40" : "hover:bg-slate-50/70"}`}>
                    <td className="flex md:table-cell items-start justify-between gap-2 md:py-2.5 md:px-3">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {idx < 3 && (r.rightCount || 0) + (r.leftCount || 0) > 0 && <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-emerald-700 text-white">#{idx + 1}</span>}
                          <span className="font-bold text-slate-900">{r.name}</span>
                          {badge && BadgeIcon && <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${badge.cls}`}><BadgeIcon className="w-3 h-3" /> {badge.label}</span>}
                          {frozen && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-700">লকড</span>}
                        </div>
                        <p className="text-[11px] md:text-[10px] text-slate-500 mt-0.5">{r.referralCode} • {r.phone}</p>
                      </div>
                      <div className="text-right shrink-0 md:hidden">
                        <p className="font-extrabold text-emerald-700">৳{earn.toLocaleString("bn-BD")}</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">ডান {r.rightCount || 0} : বাম {r.leftCount || 0}</p>
                      </div>
                    </td>
                    <td className="hidden md:table-cell py-2.5 px-2 text-slate-600">{[r.union, r.upazila, r.district].filter(Boolean).join(", ") || "—"}</td>
                    <td className="hidden md:table-cell py-2.5 px-2 text-center font-bold text-slate-700 whitespace-nowrap">{r.rightCount || 0} : {r.leftCount || 0}</td>
                    <td className="hidden md:table-cell py-2.5 px-2 text-right font-bold text-emerald-700 whitespace-nowrap">৳{earn.toLocaleString("bn-BD")}</td>
                    <td className="block md:table-cell pt-2.5 md:py-2.5 md:px-3 md:text-right whitespace-nowrap">
                      <div className={`grid md:inline-flex gap-1.5 ${isSuperAdmin ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1"}`}>
                        {isSuperAdmin && (
                          <>
                            <button type="button" onClick={() => setBonusUser(r)} className="h-8 md:h-auto px-2 py-1 rounded-lg md:rounded text-[11px] font-bold border bg-sky-50 text-sky-700 border-sky-200">৳ বোনাস</button>
                            <button type="button" onClick={() => setTransferUser(r)} className="h-8 md:h-auto px-2 py-1 rounded-lg md:rounded text-[11px] font-bold border bg-indigo-50 text-indigo-700 border-indigo-200">ট্রান্সফার</button>
                            <button type="button" onClick={() => onToggleFreeze?.(r._id)} disabled={busy} className={`h-8 md:h-auto px-2 py-1 rounded-lg md:rounded text-[11px] font-bold border inline-flex items-center justify-center gap-1 ${frozen ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-rose-50 text-rose-600 border-rose-200"}`}>
                              {frozen ? <><Unlock className="w-3 h-3" /> আনলক</> : <><Lock className="w-3 h-3" /> লক</>}
                            </button>
                          </>
                        )}
                        <button type="button" onClick={() => onInspectTree?.(r._id)} disabled={treeLoading} className={`h-8 md:h-auto px-2.5 py-1 rounded-lg md:rounded text-[11px] font-bold text-white inline-flex items-center justify-center gap-1 ${sel ? "bg-emerald-800" : "bg-emerald-600"}`}>
                          <Eye className="w-3 h-3" /> {sel ? "দেখছেন" : "ট্রি"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {list.length > 10 && (
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-500">
                <span>পেজ <strong className="text-slate-800">{page}</strong> / {totalPages}</span>
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-md font-semibold text-slate-700 outline-none">
                  {[10, 20, 50].map((n) => <option key={n} value={n}>{n} জন</option>)}
                </select>
              </div>
              {totalPages > 1 && (
                <div className="inline-flex gap-1.5">
                  <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 font-bold text-slate-700 inline-flex items-center gap-1"><ChevronLeft className="w-3.5 h-3.5" /> আগের</button>
                  <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 font-bold text-slate-700 inline-flex items-center gap-1">পরের <ChevronRight className="w-3.5 h-3.5" /></button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {showReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-white w-full max-w-4xl max-h-[88vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden text-xs">
            <div className="p-3.5 bg-emerald-700 text-white flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm">🛒 রেফারেল রিপোর্ট ({list.length} জন)</h3>
              <div className="inline-flex items-center gap-1.5">
                <button type="button" onClick={exportExcel} className="px-2.5 py-1.5 rounded-lg bg-white text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Excel</button>
                <button type="button" onClick={() => window.print()} className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-[11px]">🖨️ প্রিন্ট</button>
                <button type="button" onClick={() => setShowReport(false)} className="px-2.5 py-1.5 rounded-lg bg-emerald-800 text-white font-bold text-[11px]">✕ বন্ধ</button>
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
