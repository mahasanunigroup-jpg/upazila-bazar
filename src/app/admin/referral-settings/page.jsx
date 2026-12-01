"use client";
import { useState, useEffect, useMemo } from "react";
import { MapPin, ShieldCheck, X } from "lucide-react";
import BinaryTreeView from "@/components/customer/BinaryTreeView";
import ReferralControlForm from "@/components/admin/ReferralControlForm";
import ReferralMemberTable from "@/components/admin/ReferralMemberTable";
import { getAutoDivision } from "@/utils/bdDivisionMap";

const INIT_FILTERS = { q: "", div: "", dist: "", upa: "", uni: "" };

export default function ReferralSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [freezingUserId, setFreezingUserId] = useState(null);
  const [adminInfo, setAdminInfo] = useState({
    role: "",
    isSuperAdmin: false,
    areaLabel: "",
  });
  const [topReferrers, setTopReferrers] = useState([]);
  const [filters, setFilters] = useState(INIT_FILTERS);
  const [selectedTree, setSelectedTree] = useState(null);
  const [treeLoading, setTreeLoading] = useState(false);
  const [form, setForm] = useState({
    isReferralActive: true,
    orderCommissionPercent: 2,
    milestones: [],
  });

  useEffect(() => {
    fetch(`/api/admin/referral-settings?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.adminInfo) setAdminInfo(d.adminInfo);
        if (d.settings) setForm(d.settings);
        if (d.topReferrers) setTopReferrers(d.topReferrers);
      })
      .finally(() => setLoading(false));
  }, []);

  const isDiv = filters.div && filters.div !== "ALL";

  const {
    divisions,
    districts,
    upazilas,
    unions,
    filtered,
    totalPaid,
    totalMilestones,
  } = useMemo(() => {
    const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort();
    const byDiv = topReferrers.filter(
      (r) => !isDiv || getAutoDivision(r) === filters.div,
    );
    const byDist = byDiv.filter(
      (r) => !filters.dist || r.district === filters.dist,
    );
    const byUpa = byDist.filter(
      (r) => !filters.upa || r.upazila === filters.upa,
    );
    const q = filters.q.toLowerCase().trim();

    const list = byUpa.filter((r) => {
      if (filters.uni && r.union !== filters.uni) return false;
      return (
        !q ||
        r.name?.toLowerCase().includes(q) ||
        r.phone?.includes(q) ||
        r.referralCode?.toLowerCase().includes(q)
      );
    });

    return {
      divisions: uniq(topReferrers.map(getAutoDivision)),
      districts: uniq(byDiv.map((r) => r.district)),
      upazilas: uniq(byDist.map((r) => r.upazila)),
      unions: uniq(byUpa.map((r) => r.union)),
      filtered: list,
      totalPaid: list.reduce(
        (s, r) => s + Number(r.totalReferralEarned || 0),
        0,
      ),
      totalMilestones: list.reduce(
        (s, r) => s + (r.achievedMilestones?.length || 0),
        0,
      ),
    };
  }, [topReferrers, isDiv, filters]);

  const handleToggleFreeze = async (userId, nextStatus) => {
    setFreezingUserId(userId);
    try {
      const res = await fetch("/api/admin/referral-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, isReferralFrozen: nextStatus }),
      });
      if (res.ok)
        setTopReferrers((prev) =>
          prev.map((u) =>
            u._id === userId ? { ...u, isReferralFrozen: nextStatus } : u,
          ),
        );
    } finally {
      setFreezingUserId(null);
    }
  };

  const handleInspectTree = async (memberId) => {
    setTreeLoading(true);
    try {
      const res = await fetch(
        `/api/admin/referral-settings?userId=${memberId}&t=${Date.now()}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      if (res.ok && data.tree) {
        setSelectedTree(data.tree);
        setTimeout(
          () =>
            document
              .getElementById("admin-tree-viewer")
              ?.scrollIntoView({ behavior: "smooth" }),
          80,
        );
      } else alert(data.error || "ট্রি লোড করা যায়নি");
    } finally {
      setTreeLoading(false);
    }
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
          milestones: form.milestones.map((m) => ({
            title: m.title,
            pairCount: Number(m.pairCount) || 0,
            bonusAmountOrPercent: Number(m.bonusAmountOrPercent) || 0,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setForm(data.settings);
        alert("রেফারেল সেটিংস সেভ হয়েছে!");
      } else alert("এরর: " + (data.error || "সেভ ব্যর্থ"));
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="p-4 sm:p-6 max-w-6xl mx-auto h-64 bg-slate-100 rounded-xl animate-pulse" />
    );

  const stats = [
    {
      label: "অর্ডার কমিশন হার",
      val: `${form.orderCommissionPercent}%`,
      color: "text-emerald-600",
    },
    {
      label: "সক্রিয় মাইলস্টোন",
      val: `${form.milestones.length} টি`,
      color: "text-slate-800",
    },
    {
      label: "তালিকাভুক্ত রেফারার",
      val: `${filtered.length} জন`,
      color: "text-blue-600",
    },
    {
      label: "মোট প্রদত্ত কমিশন",
      val: `৳${totalPaid.toLocaleString("bn-BD")}`,
      color: "text-amber-600",
    },
    {
      label: "অর্জিত মাইলস্টোন",
      val: `${totalMilestones} টি`,
      color: "text-purple-600",
    },
  ];

  const setFilter = (key) => (val) => setFilters((f) => ({ ...f, [key]: val }));

  return (
    <div className="p-3.5 sm:p-6 max-w-6xl mx-auto space-y-5 text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900">
            {adminInfo.isSuperAdmin
              ? "বাইনারি রেফারেল ও মাইলস্টোন কন্ট্রোল"
              : "আঞ্চলিক বাইনারি রেফারেল নেটওয়ার্ক"}
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <MapPin className="w-3.5 h-3.5" /> {adminInfo.areaLabel}
          </span>
        </div>

        {adminInfo.isSuperAdmin ? (
          <label className="flex items-center gap-3 cursor-pointer bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200">
            <span className="text-xs sm:text-sm font-semibold">
              {form.isReferralActive
                ? "সিস্টেম চালু (ON)"
                : "সিস্টেম বন্ধ (OFF)"}
            </span>
            <input
              type="checkbox"
              checked={form.isReferralActive}
              onChange={(e) =>
                setForm({ ...form, isReferralActive: e.target.checked })
              }
              className="w-4 h-4 accent-emerald-600 cursor-pointer"
            />
          </label>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> রিড-অনলি এরিয়া
            ভিউ
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm"
          >
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
              {s.label}
            </p>
            <p className={`text-lg sm:text-2xl font-bold mt-1 ${s.color}`}>
              {s.val}
            </p>
          </div>
        ))}
      </div>

      {adminInfo.isSuperAdmin && (
        <ReferralControlForm
          form={form}
          setForm={setForm}
          saving={saving}
          onSave={handleSave}
        />
      )}

      {selectedTree && (
        <div id="admin-tree-viewer" className="space-y-2">
          <div className="flex items-center justify-between bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200">
            <span className="text-xs sm:text-sm font-bold text-emerald-900">
              সদস্য: {selectedTree.root.name} ({selectedTree.root.referralCode})
              — {selectedTree.root.area || "এলাকা উল্লেখ নেই"}
            </span>
            <button
              type="button"
              onClick={() => setSelectedTree(null)}
              className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <BinaryTreeView tree={selectedTree} milestones={form.milestones} />
        </div>
      )}

      <ReferralMemberTable
        milestones={form.milestones}
        isSuperAdmin={adminInfo.isSuperAdmin}
        referrers={filtered}
        searchQuery={filters.q}
        setSearchQuery={setFilter("q")}
        divisions={divisions}
        districts={districts}
        upazilas={upazilas}
        unions={unions}
        selectedDivision={filters.div}
        setSelectedDivision={setFilter("div")}
        selectedDistrict={filters.dist}
        setSelectedDistrict={setFilter("dist")}
        selectedUpazila={filters.upa}
        setSelectedUpazila={setFilter("upa")}
        selectedUnion={filters.uni}
        setSelectedUnion={setFilter("uni")}
        onResetFilters={() => setFilters(INIT_FILTERS)}
        treeLoading={treeLoading}
        onInspectTree={handleInspectTree}
        onToggleFreeze={handleToggleFreeze}
        freezingUserId={freezingUserId}
        selectedUserId={selectedTree?.root?.id}
      />
    </div>
  );
}
