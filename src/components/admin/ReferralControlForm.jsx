"use client";

export default function ReferralControlForm({ form, setForm, saving, onSave }) {
  const addMilestone = () =>
    setForm({
      ...form,
      milestones: [...form.milestones, { pairCount: 50, bonusAmountOrPercent: 15, title: "নতুন মাইলস্টোন" }],
    });

  const removeMilestone = (idx) =>
    setForm({ ...form, milestones: form.milestones.filter((_, i) => i !== idx) });

  const updateMilestone = (idx, field, val) =>
    setForm({
      ...form,
      milestones: form.milestones.map((m, i) => (i === idx ? { ...m, [field]: val } : m)),
    });

  return (
    <form onSubmit={onSave} className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <label className="text-xs sm:text-sm font-bold text-slate-800">
          প্ল্যাটফর্ম কমিশন থেকে রেফারেল বোনাস (%)
        </label>
        <input
          type="number"
          step="0.1"
          min="0"
          value={form.orderCommissionPercent === 0 ? "" : form.orderCommissionPercent}
          placeholder="0"
          onChange={(e) => setForm({ ...form, orderCommissionPercent: e.target.value === "" ? "" : e.target.value })}
          className="w-full sm:w-44 px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
          required
        />
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs sm:text-sm font-bold text-slate-800">মাইলস্টোন বোনাস সেটআপ (ডান : বাম)</h2>
          <button
            type="button"
            onClick={addMilestone}
            className="text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold px-2.5 py-1 rounded-lg border border-emerald-200 shrink-0 cursor-pointer"
          >
            + নতুন মাইলস্টোন
          </button>
        </div>

        <div className="space-y-2">
          {form.milestones.map((m, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 items-end">
              <div className="col-span-9 sm:col-span-5">
                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">টাইটেল</label>
                <input
                  type="text"
                  value={m.title}
                  onChange={(e) => updateMilestone(idx, "title", e.target.value)}
                  className="w-full px-2.5 py-1 text-xs sm:text-sm bg-white border border-slate-300 rounded"
                  placeholder="যেমন: ব্রোঞ্জ অ্যাচিভার"
                />
              </div>

              <div className="col-span-3 sm:col-span-1 sm:order-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeMilestone(idx)}
                  className="w-full sm:w-auto text-[11px] font-bold text-rose-600 hover:bg-rose-50 px-2 py-1 rounded border border-rose-200 cursor-pointer"
                >
                  মুছুন
                </button>
              </div>

              <div className="col-span-6 sm:col-span-3">
                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">পেয়ার (ডান=বাম)</label>
                <input
                  type="number"
                  value={m.pairCount}
                  onChange={(e) => updateMilestone(idx, "pairCount", e.target.value)}
                  className="w-full px-2.5 py-1 text-xs sm:text-sm bg-white border border-slate-300 rounded"
                />
              </div>

              <div className="col-span-6 sm:col-span-3">
                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">এক্সট্রা বোনাস (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={m.bonusAmountOrPercent}
                  onChange={(e) => updateMilestone(idx, "bonusAmountOrPercent", e.target.value)}
                  className="w-full px-2.5 py-1 text-xs sm:text-sm bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-5 py-2 rounded-lg transition cursor-pointer"
      >
        {saving ? "সেভ হচ্ছে..." : "সেটিংস সেভ করুন"}
      </button>
    </form>
  );
}
