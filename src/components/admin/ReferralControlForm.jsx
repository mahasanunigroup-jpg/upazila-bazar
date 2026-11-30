"use client";

export default function ReferralControlForm({
  form,
  setForm,
  saving,
  onSave,
}) {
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

  return (
    <form
      onSubmit={onSave}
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
          value={
            form.orderCommissionPercent === 0 ? "" : form.orderCommissionPercent
          }
          placeholder="0"
          onChange={(e) =>
            setForm({
              ...form,
              orderCommissionPercent:
                e.target.value === "" ? "" : e.target.value,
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
            className="text-xs md:text-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold px-3 py-1.5 rounded-lg border border-emerald-200 cursor-pointer"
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
                  onChange={(e) =>
                    updateMilestone(idx, "pairCount", e.target.value)
                  }
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block">
                  এক্সট্রা বোনাস (%)
                </label>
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
                  className="text-xs font-semibold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 cursor-pointer"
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
        className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold px-6 py-2.5 rounded-xl transition cursor-pointer"
      >
        {saving ? "সেভ হচ্ছে..." : "সেটিংস সেভ করুন"}
      </button>
    </form>
  );
}
