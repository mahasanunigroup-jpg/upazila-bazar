"use client";
import { useState, useEffect, useMemo } from "react";
import { MapPin, Power, CheckCircle2, XCircle, Sparkles } from "lucide-react";
import { BD_LOCATIONS } from "@/data/bdLocations";
import { BD_DIVISIONS, DISTRICT_MAP } from "@/utils/bdDivisionMap";
import SearchableSelect from "@/components/SearchableSelect";

export default function ServiceAreasPage() {
  const [areas, setAreas] = useState([]);
  const [division, setDivision] = useState("ঢাকা");
  const [district, setDistrict] = useState("কিশোরগঞ্জ");
  const [upazila, setUpazila] = useState("ভৈরব");
  const [customUnion, setCustomUnion] = useState("");
  const [busy, setBusy] = useState(false);

  const getLocEntry = (dist) => {
    if (!dist) return {};
    const target = dist.normalize("NFC").trim();
    const key = Object.keys(BD_LOCATIONS).find((k) => k.normalize("NFC").trim() === target);
    return key ? BD_LOCATIONS[key] : {};
  };

  const districts = useMemo(() => DISTRICT_MAP[division] || Object.keys(BD_LOCATIONS), [division]);
  const upazilas = useMemo(() => [...new Set(Object.keys(getLocEntry(district)))], [district]);
  const unions = useMemo(() => (district && upazila ? [...new Set(getLocEntry(district)?.[upazila] || [])] : []), [district, upazila]);

  const loadAreas = () =>
    fetch("/api/admin/service-areas")
      .then((r) => r.json())
      .then((d) => setAreas(d.areas || []))
      .catch(() => setAreas([]));

  useEffect(() => {
    loadAreas();
  }, []);

  const toggleArea = async ({ div = division, dist = "", upz = "", uni = "", isActive }) => {
    if (!div) return;
    setBusy(true);
    try {
      await fetch("/api/admin/service-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          division: div.trim(),
          district: dist.trim(),
          upazila: upz.trim(),
          union: uni.trim(),
          isActive,
        }),
      });
      await loadAreas();
    } finally {
      setBusy(false);
    }
  };

  const findRule = (div, dist = "", upz = "", uni = "") =>
    areas.find((a) => a.division === div && (a.district || "") === dist && (a.upazila || "") === upz && (a.union || "") === uni);

  const isOn = (div, dist = "", upz = "", uni = "") => {
    const exact = findRule(div, dist, upz, uni);
    if (exact) return exact.isActive;
    if (dist && upz && uni) {
      const upzRule = findRule(div, dist, upz, "");
      if (upzRule) return upzRule.isActive;
    }
    if (dist && upz) {
      const distRule = findRule(div, dist, "", "");
      if (distRule) return distRule.isActive;
    }
    if (dist) {
      const divRule = findRule(div, "", "", "");
      if (divRule) return divRule.isActive;
    }
    return false;
  };

  const getAreaTitle = (a) => {
    if (a.union) return `${a.union} ইউনিয়ন`;
    if (a.upazila) return `পুরো ${a.upazila} উপজেলা`;
    if (a.district) return `পুরো ${a.district} জেলা`;
    return `পুরো ${a.division} বিভাগ`;
  };

    const activeList = areas.filter((a) => a.isActive !== false);
  const blockedList = areas.filter((a) => a.isActive === false);

  return (
    <div className="space-y-4 text-xs sm:text-sm">
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" /> এরিয়া-ভিত্তিক সার্ভিস ON/OFF কন্ট্রোল
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">বিভাগ, জেলা, উপজেলা অথবা নির্দিষ্ট ইউনিয়ন ১ ক্লিকে চালু বা বন্ধ করুন</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs">
          সক্রিয় এরিয়া: {activeList.length} টি
        </span>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">১. বিভাগ ({BD_DIVISIONS.length} টি)</label>
            <SearchableSelect
              options={BD_DIVISIONS}
              value={division}
              placeholder="বিভাগ খুঁজুন..."
              onChange={(val) => {
                setDivision(val);
                setDistrict("");
                setUpazila("");
              }}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">২. জেলা ({districts.length} টি)</label>
            <SearchableSelect
              options={districts}
              value={district}
              placeholder="জেলা খুঁজুন..."
              disabled={!division}
              onChange={(val) => {
                setDistrict(val);
                setUpazila("");
              }}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">৩. উপজেলা / থানা ({upazilas.length} টি)</label>
            <SearchableSelect
              options={upazilas}
              value={upazila}
              placeholder="উপজেলা খুঁজুন..."
              disabled={!district}
              onChange={(val) => setUpazila(val)}
            />
          </div>
        </div>

        {division && (() => {
          const target = upazila
            ? { div: division, dist: district, upz: upazila, label: `পুরো ${upazila} উপজেলা`, active: isOn(division, district, upazila, "") }
            : district
            ? { div: division, dist: district, upz: "", label: `পুরো ${district} জেলা`, active: isOn(division, district, "", "") }
            : { div: division, dist: "", upz: "", label: `পুরো ${division} বিভাগ`, active: isOn(division, "", "", "") };

          return (
            <div className="pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => toggleArea({ ...target, isActive: !target.active })}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition ${
                  target.active
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                }`}
              >
                {target.active ? `✅ ${target.label} চালু আছে` : `${target.label} চালু করুন`}
              </button>
            </div>
          );
        })()}

        {district && upazila && (
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <p className="font-bold text-slate-800 flex items-center gap-1.5 text-xs sm:text-sm">
              <Sparkles className="w-4 h-4 text-emerald-600" /> {upazila} উপজেলার ইউনিয়নসমূহ ({unions.length} টি)
            </p>

            <div className="flex flex-wrap gap-1.5">
              {unions.map((u) => {
                const active = isOn(division, district, upazila, u);
                return (
                  <button
                    key={`${district}-${upazila}-${u}`}
                    type="button"
                    disabled={busy}
                    onClick={() => toggleArea({ div: division, dist: district, upz: upazila, uni: u, isActive: !active })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition inline-flex items-center gap-1 ${
                      active ? "bg-emerald-50 text-emerald-800 border-emerald-400" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {active ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-slate-400" />}
                    {u}
                  </button>
                );
              })}
            </div>

                       <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customUnion.trim()) return;
                toggleArea({ div: division, dist: district, upz: upazila, uni: customUnion.trim(), isActive: true });
                setCustomUnion("");
              }}
              className="flex flex-col sm:flex-row gap-2 pt-1"
            >
              <input
                type="text"
                value={customUnion}
                onChange={(e) => setCustomUnion(e.target.value)}
                placeholder="তালিকায় নেই এমন এলাকা/ইউনিয়নের নাম লিখুন..."
                className="w-full min-w-0 flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={busy || !customUnion.trim()}
                className="w-full sm:w-auto shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white transition cursor-pointer"
              >
                + যোগ ও চালু করুন
              </button>
            </form>

          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3.5 bg-emerald-50/70 border-b border-slate-200 font-bold text-emerald-900 text-xs sm:text-sm">
          ✅ বর্তমানে সক্রিয় (ON) এলাকাসমূহ ({activeList.length})
        </div>
        {!activeList.length ? (
          <p className="p-6 text-center text-xs text-rose-500 font-semibold">বর্তমানে কোনো এলাকা চালু নেই! সব এলাকায় অর্ডার ও রেজিস্ট্রেশন বন্ধ আছে।</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeList.map((a) => (
              <div key={a._id} className="p-3 sm:px-4 flex items-center justify-between gap-2 hover:bg-slate-50">
                <div>
                  <p className="font-bold text-slate-900 text-xs sm:text-sm">{getAreaTitle(a)}</p>
                  <p className="text-[11px] text-slate-500">{[a.union, a.upazila, a.district, a.division].filter(Boolean).join(", ")}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleArea({ div: a.division, dist: a.district || "", upz: a.upazila || "", uni: a.union || "", isActive: false })}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 inline-flex items-center gap-1 shrink-0"
                >
                  <Power className="w-3.5 h-3.5" /> বন্ধ (OFF) করুন
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {blockedList.length > 0 && (
        <div className="bg-white rounded-xl border border-rose-200 shadow-sm overflow-hidden">
          <div className="p-3.5 bg-rose-50/70 border-b border-rose-200 font-bold text-rose-900 text-xs sm:text-sm">
            🚫 সাময়িক বন্ধ / ব্লকড (OFF) এলাকাসমূহ ({blockedList.length})
          </div>
          <div className="divide-y divide-rose-100">
            {blockedList.map((a) => (
              <div key={a._id} className="p-3 sm:px-4 flex items-center justify-between gap-2 bg-rose-50/20 hover:bg-rose-50/50">
                <div>
                  <p className="font-bold text-rose-950 text-xs sm:text-sm">{getAreaTitle(a)}</p>
                  <p className="text-[11px] text-rose-600/80">{[a.union, a.upazila, a.district, a.division].filter(Boolean).join(", ")}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleArea({ div: a.division, dist: a.district || "", upz: a.upazila || "", uni: a.union || "", isActive: true })}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 shrink-0"
                >
                  <Power className="w-3.5 h-3.5" /> চালু (ON) করুন
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
