"use client";
import { GitBranch, Eye, Search, Filter, RotateCcw, MapPin } from "lucide-react";

export default function ReferralMemberTable({
  isSuperAdmin,
  referrers,
  searchQuery,
  setSearchQuery,
  divisions = [],
  districts = [],
  upazilas = [],
  unions = [],
  selectedDivision,
  setSelectedDivision,
  selectedDistrict,
  setSelectedDistrict,
  selectedUpazila,
  setSelectedUpazila,
  selectedUnion,
  setSelectedUnion,
  onResetFilters,
  treeLoading,
  onInspectTree,
}) {
  const hasActiveFilter = Boolean(
    selectedDivision || selectedDistrict || selectedUpazila || selectedUnion || searchQuery.trim()
  );
  const shouldShowTable = !isSuperAdmin || hasActiveFilter;

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-emerald-600" />
            সদস্যদের রেফারেল তালিকা ও ট্রি ভিউ
          </h2>
          <p className="text-xs text-slate-500">
            {isSuperAdmin ? "বিভাগ (বা সব), জেলা, উপজেলা, ইউনিয়ন বা নাম দিয়ে খুঁজুন" : "আপনার এলাকার সদস্যদের তালিকা"}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="নাম, কোড বা ফোন খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {isSuperAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200">
          <div className="relative">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedDivision}
              onChange={(e) => { setSelectedDivision(e.target.value); setSelectedDistrict(""); setSelectedUpazila(""); setSelectedUnion(""); }}
              className="w-full pl-8 pr-2.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-600 cursor-pointer"
            >
              <option value="">বিভাগ নির্বাচন করুন</option>
              <option value="ALL">সব বিভাগ (All)</option>
              {divisions.map((div) => <option key={div} value={div}>{div}</option>)}
            </select>
          </div>

          <select
            value={selectedDistrict}
            onChange={(e) => { setSelectedDistrict(e.target.value); setSelectedUpazila(""); setSelectedUnion(""); }}
            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-600 cursor-pointer"
          >
            <option value="">জেলা ({districts.length})</option>
            {districts.map((dist) => <option key={dist} value={dist}>{dist}</option>)}
          </select>

          <select
            value={selectedUpazila}
            onChange={(e) => { setSelectedUpazila(e.target.value); setSelectedUnion(""); }}
            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-600 cursor-pointer"
          >
            <option value="">উপজেলা ({upazilas.length})</option>
            {upazilas.map((upa) => <option key={upa} value={upa}>{upa}</option>)}
          </select>

          <select
            value={selectedUnion}
            onChange={(e) => setSelectedUnion(e.target.value)}
            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-600 cursor-pointer"
          >
            <option value="">ইউনিয়ন ({unions.length})</option>
            {unions.map((uni) => <option key={uni} value={uni}>{uni}</option>)}
          </select>

          <button
            type="button"
            onClick={onResetFilters}
            disabled={!hasActiveFilter}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> রিসেট
          </button>
        </div>
      )}

      {!shouldShowTable ? (
        <div className="py-8 px-4 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
          <MapPin className="w-6 h-6 text-emerald-600 mx-auto mb-1.5 opacity-80" />
          <p className="text-xs sm:text-sm font-bold text-slate-700">
            তালিকা দেখতে বিভাগ (বা সব বিভাগ), জেলা, উপজেলা অথবা ইউনিয়ন সিলেক্ট করুন
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="p-3 font-semibold">সদস্য ও কোড</th>
                <th className="p-3 font-semibold">এলাকা</th>
                <th className="p-3 font-semibold text-center">ডান : বাম</th>
                <th className="p-3 font-semibold text-right">রেফারেল আয়</th>
                <th className="p-3 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {referrers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">কোনো সদস্য পাওয়া যায়নি।</td>
                </tr>
              ) : (
                referrers.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3">
                      <p className="font-bold text-slate-900">{r.name}</p>
                      <p className="text-[11px] font-mono text-emerald-700">{r.referralCode || "কোড নেই"} • {r.phone}</p>
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      {[r.union, r.upazila, r.district, r.division].filter(Boolean).join(", ") || "তথ্য নেই"}
                    </td>
                    <td className="p-3 text-center font-bold text-slate-800">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">ডান: {r.rightCount || 0}</span>{" "}•{" "}
                      <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700">বাম: {r.leftCount || 0}</span>
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-700">
                      ৳{Number(r.totalReferralEarned || 0).toLocaleString("bn-BD")}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        disabled={treeLoading}
                        onClick={() => onInspectTree(r._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> ট্রি দেখুন
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
