"use client";
import { useState } from "react";
import { GitBranch, Eye, Search, Filter, RotateCcw, MapPin, Lock, Unlock, Crown, Trophy, Medal, Star } from "lucide-react";

const TIERS = [
  { cls: "bg-sky-100 text-sky-900 border-sky-300", Icon: Star },
  { cls: "bg-orange-200 text-orange-950 border-orange-400", Icon: Medal },
  { cls: "bg-slate-200 text-slate-900 border-slate-400", Icon: Trophy },
  { cls: "bg-yellow-200 text-yellow-950 border-yellow-500", Icon: Crown },
];

const getBadge = (r, milestones = []) => {
  const pairs = Math.min(r.rightCount || 0, r.leftCount || 0);
  const sorted = [...milestones].filter((m) => m.pairCount > 0).sort((a, b) => a.pairCount - b.pairCount);
  const idx = sorted.map((m) => pairs >= m.pairCount).lastIndexOf(true);
  if (idx < 0) return null;

  const title = sorted[idx].title || "";
  const tier = /গোল্ড|gold/i.test(title)
    ? TIERS[3]
    : /সিলভার|silver/i.test(title)
    ? TIERS[2]
    : /ব্রোঞ্জ|bronze/i.test(title)
    ? TIERS[1]
    : TIERS[Math.min(idx, 3)];

  return { label: title, cls: tier.cls, Icon: tier.Icon };
};

export default function ReferralMemberTable({
  isSuperAdmin, referrers = [], milestones = [], searchQuery, setSearchQuery,
  divisions = [], districts = [], upazilas = [], unions = [],
  selectedDivision, setSelectedDivision, selectedDistrict, setSelectedDistrict,
  selectedUpazila, setSelectedUpazila, selectedUnion, setSelectedUnion,
  onResetFilters, treeLoading, onInspectTree, onToggleFreeze, freezingUserId, selectedUserId,
}) {
  const [status, setStatus] = useState("all");
  const hasFilter = Boolean(selectedDivision || selectedDistrict || selectedUpazila || selectedUnion || searchQuery.trim());
  const showTable = !isSuperAdmin || hasFilter;

  const list = referrers.filter((r) =>
    status === "frozen" ? r.isReferralFrozen : status === "active" ? !r.isReferralFrozen : status === "achievers" ? Boolean(getBadge(r, milestones)) : true
  );

  return (
    <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
            <GitBranch className="w-4 h-4 text-emerald-600" /> সদস্যদের রেফারেল তালিকা ও টপ অ্যাচিভার্স
          </h2>
          <p className="text-[11px] text-slate-500">{isSuperAdmin ? "এলাকা বা নাম দিয়ে খুঁজুন ও ফ্রড কন্ট্রোল করুন" : "আপনার এলাকার সদস্য তালিকা"}</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-2 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none">
            <option value="all">সব সদস্য</option>
            <option value="achievers">🏆 মাইলস্টোন জয়ী</option>
            <option value="active">সক্রিয়</option>
            <option value="frozen">লকড</option>
          </select>
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="নাম, কোড বা ফোন..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-emerald-600" />
          </div>
        </div>
      </div>

      {isSuperAdmin && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
          <div className="relative col-span-2 sm:col-span-1">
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
          <button type="button" onClick={onResetFilters} disabled={!hasFilter} className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700">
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
        <div className="overflow-x-auto -mx-3.5 sm:mx-0">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">সদস্য ও র‍্যাংক</th>
                <th className="py-2.5 px-2 font-semibold hidden md:table-cell">এলাকা</th>
                <th className="py-2.5 px-2 font-semibold text-center">ডান : বাম</th>
                <th className="py-2.5 px-2 font-semibold text-right">আয়</th>
                <th className="py-2.5 px-3 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r, idx) => {
                const frozen = Boolean(r.isReferralFrozen), busy = freezingUserId === r._id, sel = selectedUserId === r._id;
                const badge = getBadge(r, milestones);
                const BadgeIcon = badge?.Icon;
                return (
                  <tr key={r._id} className={`transition ${sel ? "bg-emerald-100/80 ring-1 ring-inset ring-emerald-500" : frozen ? "bg-rose-50/40" : "hover:bg-slate-50/70"}`}>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {idx < 3 && (r.rightCount || 0) + (r.leftCount || 0) > 0 && <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-emerald-700 text-white">#{idx + 1}</span>}
                        <span className="font-bold text-slate-900">{r.name}</span>
                        {badge && BadgeIcon && (
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${badge.cls}`}>
                            <BadgeIcon className="w-3 h-3" /> {badge.label}
                          </span>
                        )}
                        {sel && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white">নির্বাচিত</span>}
                        {frozen && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-700">লকড</span>}
                      </div>
                      <p className="text-[10px] font-mono text-emerald-700 mt-0.5">{r.referralCode || "N/A"} • {r.phone}</p>
                      <p className="text-[10px] text-slate-500 md:hidden truncate max-w-[140px]">{[r.upazila, r.district].filter(Boolean).join(", ")}</p>
                    </td>
                    <td className="py-2.5 px-2 text-[11px] text-slate-600 hidden md:table-cell">{[r.union, r.upazila, r.district].filter(Boolean).join(", ") || "—"}</td>
                    <td className="py-2.5 px-2 text-center font-bold whitespace-nowrap"><span className="text-emerald-700">{r.rightCount || 0}</span> : <span className="text-teal-700">{r.leftCount || 0}</span></td>
                    <td className="py-2.5 px-2 text-right font-bold text-emerald-700 whitespace-nowrap">৳{Number(r.totalReferralEarned || 0).toLocaleString("bn-BD")}</td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {isSuperAdmin && onToggleFreeze && (
                          <button type="button" disabled={busy} onClick={() => onToggleFreeze(r._id, !frozen)} className={`p-1.5 sm:px-2 sm:py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${frozen ? "bg-amber-100 text-amber-800" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>
                            {frozen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                            <span className="hidden sm:inline">{busy ? "..." : frozen ? "আনলক" : "লক"}</span>
                          </button>
                        )}
                        <button type="button" disabled={treeLoading} onClick={() => onInspectTree(r._id)} className={`p-1.5 sm:px-2.5 sm:py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${sel ? "bg-slate-800 text-white" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}>
                          <Eye className="w-3 h-3" />
                          <span className="hidden sm:inline">{sel ? "দেখছেন" : "ট্রি"}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
