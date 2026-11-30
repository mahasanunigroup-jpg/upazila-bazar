"use client";
import { useState, useEffect, useMemo } from "react";
import { MapPin, ShieldCheck } from "lucide-react";
import BinaryTreeView from "@/components/customer/BinaryTreeView";
import ReferralControlForm from "@/components/admin/ReferralControlForm";
import ReferralMemberTable from "@/components/admin/ReferralMemberTable";
import { BD_DIVISIONS, getAutoDivision } from "@/utils/bdDivisionMap";

export default function ReferralSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adminInfo, setAdminInfo] = useState({ role: "", isSuperAdmin: false, areaLabel: "" });
  const [topReferrers, setTopReferrers] = useState([]);
  const [filters, setFilters] = useState({ q: "", div: "", dist: "", upa: "", uni: "" });
  const [selectedTree, setSelectedTree] = useState(null);
  const [treeLoading, setTreeLoading] = useState(false);
  const [form, setForm] = useState({ isReferralActive: true, orderCommissionPercent: 2, milestones: [] });

  useEffect(() => {
    fetch(`/api/admin/referral-settings?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.adminInfo) setAdminInfo(data.adminInfo);
        if (data.settings) setForm(data.settings);
        if (data.topReferrers) setTopReferrers(data.topReferrers);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);
const availableDivisions = useMemo(
  () => [...new Set(topReferrers.map((r) => getAutoDivision(r)).filter(Boolean))].sort(),
  [topReferrers]
);

  const isDiv = filters.div && filters.div !== "ALL";
  const districts = useMemo(() => [...new Set(topReferrers.filter((r) => !isDiv || getAutoDivision(r) === filters.div).map((r) => r.district).filter(Boolean))].sort(), [topReferrers, isDiv, filters.div]);
  const upazilas = useMemo(() => [...new Set(topReferrers.filter((r) => (!isDiv || getAutoDivision(r) === filters.div) && (!filters.dist || r.district === filters.dist)).map((r) => r.upazila).filter(Boolean))].sort(), [topReferrers, isDiv, filters]);
  const unions = useMemo(() => [...new Set(topReferrers.filter((r) => (!isDiv || getAutoDivision(r) === filters.div) && (!filters.dist || r.district === filters.dist) && (!filters.upa || r.upazila === filters.upa)).map((r) => r.union).filter(Boolean))].sort(), [topReferrers, isDiv, filters]);

  const filteredReferrers = useMemo(() => {
    const q = filters.q.toLowerCase().trim();
    return topReferrers.filter((r) => {
      if (isDiv && getAutoDivision(r) !== filters.div) return false;
      if (filters.dist && r.district !== filters.dist) return false;
      if (filters.upa && r.upazila !== filters.upa) return false;
      if (filters.uni && r.union !== filters.uni) return false;
      return !q || r.name?.toLowerCase().includes(q) || r.phone?.includes(q) || r.referralCode?.toLowerCase().includes(q);
    });
  }, [topReferrers, isDiv, filters]);

  const totalPaid = useMemo(() => filteredReferrers.reduce((s, r) => s + Number(r.totalReferralEarned || 0), 0), [filteredReferrers]);
  const totalMilestones = useMemo(() => filteredReferrers.reduce((s, r) => s + (r.achievedMilestones?.length || 0), 0), [filteredReferrers]);

  const handleToggleFreeze = async (userId, currentStatus) => {
    const res = await fetch("/api/admin/referral-settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isReferralFrozen: !currentStatus }),
    });
    if (res.ok) setTopReferrers((prev) => prev.map((u) => (u._id === userId ? { ...u, isReferralFrozen: !currentStatus } : u)));
  };

  const handleInspectTree = async (memberId) => {
    setTreeLoading(true);
    try {
      const res = await fetch(`/api/admin/referral-settings?userId=${memberId}&t=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.tree) {
        setSelectedTree(data.tree);
        setTimeout(() => document.getElementById("admin-tree-viewer")?.scrollIntoView({ behavior: "smooth" }), 100);
      } else alert(data.error || "ট্রি লোড করা যায়নি");
    } finally { setTreeLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!adminInfo.isSuperAdmin) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/referral-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          orderCommissionPercent: Number(form.orderCommissionPercent) || 0,
          milestones: form.milestones.map((m) => ({ title: m.title, pairCount: Number(m.pairCount) || 0, bonusAmountOrPercent: Number(m.bonusAmountOrPercent) || 0 })),
        }),
      });
      const data = await res.json();
      if (res.ok && data.settings) { setForm(data.settings); alert("রেফারেল সেটিংস সেভ হয়েছে!"); }
      else alert("এরর: " + (data.error || "সেভ ব্যর্থ"));
    } finally { setSaving(false); }
  };

  if (loading) return <div className="p-6 max-w-6xl mx-auto h-64 bg-slate-100 rounded-xl animate-pulse" />;

  const stats = [
    { label: "অর্ডার কমিশন হার", val: `${form.orderCommissionPercent}%`, color: "text-emerald-600" },
    { label: "সক্রিয় মাইলস্টোন", val: `${form.milestones.length} টি`, color: "text-slate-800" },
    { label: "তালিকাভুক্ত রেফারার", val: `${filteredReferrers.length} জন`, color: "text-blue-600" },
    { label: "মোট প্রদত্ত কমিশন", val: `৳${totalPaid.toLocaleString("bn-BD")}`, color: "text-amber-600" },
    { label: "অর্জিত মাইলস্টোন", val: `${totalMilestones} টি`, color: "text-purple-600" },
  ];

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6 text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">
            {adminInfo.isSuperAdmin ? "বাইনারি রেফারেল ও মাইলস্টোন কন্ট্রোল" : "আঞ্চলিক বাইনারি রেফারেল নেটওয়ার্ক"}
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <MapPin className="w-3.5 h-3.5" /> {adminInfo.areaLabel}
          </span>
        </div>
        {adminInfo.isSuperAdmin ? (
          <label className="flex items-center gap-3 cursor-pointer bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
            <span className="text-sm font-semibold">{form.isReferralActive ? "সিস্টেম চালু (ON)" : "সিস্টেম বন্ধ (OFF)"}</span>
            <input type="checkbox" checked={form.isReferralActive} onChange={(e) => setForm({ ...form, isReferralActive: e.target.checked })} className="w-5 h-5 accent-emerald-600 cursor-pointer" />
          </label>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> রিড-অনলি এরিয়া ভিউ
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-medium">{s.label}</p>
            <p className={`text-xl sm:text-2xl font-bold mt-1 ${s.color}`}>{s.val}</p>
          </div>
        ))}
      </div>

      {adminInfo.isSuperAdmin && <ReferralControlForm form={form} setForm={setForm} saving={saving} onSave={handleSave} />}

      {selectedTree && (
        <div id="admin-tree-viewer" className="space-y-2">
          <div className="flex items-center justify-between bg-emerald-50 px-4 py-2.5 rounded-xl border border-emerald-200">
            <span className="text-xs sm:text-sm font-bold text-emerald-900">
              সদস্য: {selectedTree.root.name} ({selectedTree.root.referralCode}) — {selectedTree.root.area || "এলাকা উল্লেখ নেই"}
            </span>
            <button type="button" onClick={() => setSelectedTree(null)} className="text-xs font-bold text-red-600 hover:underline cursor-pointer">ট্রি বন্ধ করুন</button>
          </div>
          <BinaryTreeView tree={selectedTree} />
        </div>
      )}

           <ReferralMemberTable
        isSuperAdmin={adminInfo.isSuperAdmin}
        referrers={filteredReferrers}
        searchQuery={filters.q}
        setSearchQuery={(q) => setFilters((p) => ({ ...p, q }))}
        divisions={availableDivisions}
        districts={districts}
        upazilas={upazilas}
        unions={unions}
        selectedDivision={filters.div}
        setSelectedDivision={(div) => setFilters((p) => ({ ...p, div, dist: "", upa: "", uni: "" }))}
        selectedDistrict={filters.dist}
        setSelectedDistrict={(dist) => setFilters((p) => ({ ...p, dist, upa: "", uni: "" }))}
        selectedUpazila={filters.upa}
        setSelectedUpazila={(upa) => setFilters((p) => ({ ...p, upa, uni: "" }))}
        selectedUnion={filters.uni}
        setSelectedUnion={(uni) => setFilters((p) => ({ ...p, uni }))}
        onResetFilters={() => setFilters({ q: "", div: "", dist: "", upa: "", uni: "" })}
        treeLoading={treeLoading}
        onInspectTree={handleInspectTree}
        onToggleFreeze={handleToggleFreeze}
      />

    </div>
  );
}
