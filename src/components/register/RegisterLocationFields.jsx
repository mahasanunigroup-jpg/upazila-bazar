"use client";
import { useState, useEffect } from "react";
import { BD_LOCATIONS } from "@/data/bdLocations";
import SearchableSelect from "@/components/SearchableSelect";

export default function RegisterLocationFields({ formData, setFormData }) {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCustom, setIsCustom] = useState(false);

  const districts = Object.keys(BD_LOCATIONS);
  const upazilas = formData.district ? Object.keys(BD_LOCATIONS[formData.district] || {}) : [];
  const unions =
    formData.district && formData.upazila
      ? BD_LOCATIONS[formData.district]?.[formData.upazila] || []
      : [];

  useEffect(() => {
    if (!formData.district || !formData.upazila || !formData.union) {
      setMarkets([]);
      setIsCustom(false);
      return;
    }
    setLoading(true);
    const params = new URLSearchParams({
      district: formData.district,
      upazila: formData.upazila,
      union: formData.union,
    });
    fetch(`/api/markets?${params}`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.markets || [];
        setMarkets(list);
        setIsCustom(list.length === 0);
      })
      .catch(() => setIsCustom(true))
      .finally(() => setLoading(false));
  }, [formData.district, formData.upazila, formData.union]);

  return (
    <>
      <SearchableSelect
        options={districts}
        value={formData.district}
        placeholder="জেলা নির্বাচন করুন..."
        onChange={(val) =>
          setFormData({ ...formData, district: val, upazila: "", union: "", marketName: "" })
        }
      />
      <SearchableSelect
        options={upazilas}
        value={formData.upazila}
        placeholder="উপজেলা নির্বাচন করুন..."
        disabled={!formData.district}
        onChange={(val) => setFormData({ ...formData, upazila: val, union: "", marketName: "" })}
      />
      <SearchableSelect
        options={unions}
        value={formData.union}
        placeholder="ইউনিয়ন / এলাকা নির্বাচন করুন..."
        disabled={!formData.upazila}
        onChange={(val) => setFormData({ ...formData, union: val, marketName: "" })}
      />

      {formData.role === "seller" ? (
        <div className="space-y-3 p-3 rounded-xl border border-orange-200 bg-orange-50/40">
          <input
            type="text"
            placeholder="আপনার দোকানের নাম"
            className="w-full p-2.5 border border-orange-300 bg-white rounded-lg focus:outline-orange-500"
            value={formData.shopName}
            onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
            required
          />
          {!formData.union ? (
            <p className="text-xs text-gray-500">আগে জেলা, উপজেলা ও ইউনিয়ন দিন।</p>
          ) : loading ? (
            <p className="text-xs text-orange-600 animate-pulse">বাজার খোঁজা হচ্ছে...</p>
          ) : (
            <>
              {markets.length > 0 && (
                <select
                  className="w-full p-2.5 border border-orange-300 bg-white rounded-lg text-sm"
                  value={isCustom ? "__NEW__" : formData.marketName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setIsCustom(val === "__NEW__");
                    setFormData({ ...formData, marketName: val === "__NEW__" ? "" : val });
                  }}
                  required={!isCustom}
                >
                  <option value="">-- বাজার নির্বাচন করুন --</option>
                  {markets.map((m) => (
                    <option key={m} value={m}>🏪 {m}</option>
                  ))}
                  <option value="__NEW__">➕ নতুন বাজারের নাম লিখুন</option>
                </select>
              )}
              {(isCustom || markets.length === 0) && (
                <input
                  type="text"
                  placeholder="নতুন বাজার / হাটের নাম লিখুন"
                  className="w-full p-2.5 border border-orange-300 bg-white rounded-lg text-sm"
                  value={formData.marketName}
                  onChange={(e) => setFormData({ ...formData, marketName: e.target.value })}
                  required
                />
              )}
            </>
          )}
        </div>
      ) : (
        <input
          type="text"
          placeholder="গ্রাম / মহল্লা / নিকটস্থ বাজার (ঐচ্ছিক)"
          className="w-full p-2.5 border rounded-lg focus:outline-orange-500"
          value={formData.moholla}
          onChange={(e) => setFormData({ ...formData, moholla: e.target.value })}
        />
      )}
    </>
  );
}
