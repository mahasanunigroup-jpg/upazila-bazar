"use client";
import { useState, useEffect } from "react";

export default function ReferralSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topReferrers, setTopReferrers] = useState([]);
  const [form, setForm] = useState({
    isReferralActive: true,
    orderCommissionPercent: 2,
    milestones: [],
  });

  useEffect(() => {
    fetch(`/api/admin/referral-settings?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) setForm(data.settings);
        if (data.topReferrers) setTopReferrers(data.topReferrers);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        orderCommissionPercent: Number(form.orderCommissionPercent) || 0,
        milestones: form.milestones.map((m) => ({
          title: m.title,
          pairCount: Number(m.pairCount) || 0,
          bonusAmountOrPercent: Number(m.bonusAmountOrPercent) || 0,
        })),
      };

      const res = await fetch("/api/admin/referral-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      const data = text ? JSON.parse(text) : {};

      if (res.ok && data.settings) {
        setForm(data.settings);
        alert("রেফারেল সেটিংস সফলভাবে সেভ হয়েছে!");
      } else {
        alert("এরর: " + (data.error || `সার্ভার রেসপন্স (${res.status})`));
      }
    } catch (err) {
      alert("নেটওয়ার্ক বা সার্ভার এরর: " + err.message);
    } finally {
      setSaving(false);
    }
  };



  const addMilestone = () => {
    setForm({
      ...form,
      milestones: [
        ...form.milestones,
        { pairCount: 50, bonusAmountOrPercent: 15, title: "নতুন মাইলস্টোন" },
      ],
    });
  };

  const removeMilestone = (idx) => {
    setForm({
      ...form,
      milestones: form.milestones.filter((_, i) => i !== idx),
    });
  };

   const updateMilestone = (idx, field, val) => {
    const updated = [...form.milestones];
    updated[idx][field] = val;
    setForm({ ...form, milestones: updated });
  };


  if (loading) {
    return (
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-1/3"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 bg-slate-200 rounded-xl"></div>
          <div className="h-24 bg-slate-200 rounded-xl"></div>
          <div className="h-24 bg-slate-200 rounded-xl"></div>
        </div>
        <div className="h-64 bg-slate-200 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6 text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">
            বাইনারি রেফারেল ও মাইলস্টোন কন্ট্রোল
          </h1>
          <p className="text-xs md:text-sm text-slate-500">
            কর্পোরেট কাস্টমারদের ডান-বাম রেফারেল কমিশন ও বোনাস নিয়ন্ত্রণ করুন
          </p>
        </div>
        <label className="flex items-center gap-3 cursor-pointer bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
          <span className="text-sm font-semibold">
            {form.isReferralActive ? "সিস্টেম চালু (ON)" : "সিস্টেম বন্ধ (OFF)"}
          </span>
          <input
            type="checkbox"
            checked={form.isReferralActive}
            onChange={(e) => setForm({ ...form, isReferralActive: e.target.checked })}
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500 font-medium">অর্ডার কমিশন হার</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {form.orderCommissionPercent}%
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500 font-medium">সক্রিয় মাইলস্টোন লেভেল</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{form.milestones.length} টি</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500 font-medium">টপ রেফারার সংখ্যা</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{topReferrers.length} জন</p>
        </div>
      </div>
      <form
        onSubmit={handleSave}
        className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm space-y-6"
      >
        <div>
          <label className="block text-sm font-semibold mb-1">
            প্ল্যাটফর্ম কমিশন থেকে রেফারেল বোনাস (%)
          </label>
                    <input
            type="number"
            step="0.1"
            min="0"
            value={form.orderCommissionPercent === 0 ? "" : form.orderCommissionPercent}
            placeholder="0"
            onChange={(e) =>
              setForm({
                ...form,
                orderCommissionPercent: e.target.value === "" ? "" : e.target.value,
              })
            }
            className="w-full sm:w-64 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
            required
          />

        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">
              মাইলস্টোন বোনাস সেটআপ (ডান : বাম)
            </h2>
            <button
              type="button"
              onClick={addMilestone}
              className="text-xs md:text-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold px-3 py-1.5 rounded-lg border border-emerald-200"
            >
              + নতুন মাইলস্টোন
            </button>
          </div>

          <div className="space-y-3">
            {form.milestones.map((m, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 items-center"
              >
                <div>
                  <label className="text-[11px] text-slate-500 block">টাইটেল</label>
                  <input
                    type="text"
                    value={m.title}
                    onChange={(e) => updateMilestone(idx, "title", e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                    placeholder="যেমন: সিলভার"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block">
                    পেয়ার সংখ্যা (ডান=বাম)
                  </label>
                  <input
                    type="number"
                    value={m.pairCount}
                    onChange={(e) => updateMilestone(idx, "pairCount", e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block">এক্সট্রা বোনাস (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={m.bonusAmountOrPercent}
                    onChange={(e) =>
                      updateMilestone(idx, "bonusAmountOrPercent", e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                  />
                </div>
                <div className="flex justify-end pt-3 sm:pt-4">
                  <button
                    type="button"
                    onClick={() => removeMilestone(idx)}
                    className="text-xs text-red-600 hover:bg-red-50 px-3 py-1.5 rounded border border-red-200"
                  >
                    মুছুন
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:opacity-50"
        >
          {saving ? "সেভ হচ্ছে..." : "পরিবর্তন সেভ করুন"}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800">টপ কর্পোরেট রেফারার লিডারবোর্ড</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="p-3">কাস্টমার</th>
                <th className="p-3">রেফার কোড</th>
                <th className="p-3 text-center">ডান (Right)</th>
                <th className="p-3 text-center">বাম (Left)</th>
                <th className="p-3 text-right">মোট টিম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topReferrers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-4 text-center text-slate-400">
                    এখনো কোনো রেফারেল ডাটা নেই
                  </td>
                </tr>
              ) : (
                topReferrers.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="p-3 font-medium">
                      {u.name} <span className="block text-xs text-slate-400">{u.phone}</span>
                    </td>
                    <td className="p-3 font-mono text-xs text-emerald-700">
                      {u.referralCode}
                    </td>
                    <td className="p-3 text-center font-semibold">{u.rightCount}</td>
                    <td className="p-3 text-center font-semibold">{u.leftCount}</td>
                    <td className="p-3 text-right font-bold text-slate-800">
                      {u.rightCount + u.leftCount} জন
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
