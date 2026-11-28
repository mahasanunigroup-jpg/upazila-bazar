import { MapPin } from "lucide-react";

export default function CustomerAddressFields({ formData, onChange }) {
  const fields = [
    { name: "division", label: "বিভাগ", placeholder: "যেমন: ঢাকা" },
    { name: "district", label: "জেলা", placeholder: "যেমন: কিশোরগঞ্জ" },
    { name: "upazila", label: "উপজেলা", placeholder: "যেমন: ভৈরব" },
    { name: "union", label: "ইউনিয়ন / পৌরসভা", placeholder: "যেমন: শিমুলকান্দি" },
    { name: "moholla", label: "গ্রাম / মহল্লা", placeholder: "যেমন: মধ্যপাড়া" },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((field) => (
        <div key={field.name}>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            {field.label}
          </label>
          <input
            type="text"
            name={field.name}
            value={formData[field.name]}
            onChange={onChange}
            placeholder={field.placeholder}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      ))}

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          বিস্তারিত ঠিকানা
        </label>
        <div className="relative">
          <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={onChange}
            placeholder="বাসা/রোড নং বা পরিচিত স্থান"
            className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
