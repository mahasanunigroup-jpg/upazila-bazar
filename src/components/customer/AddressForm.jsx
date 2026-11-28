import { Loader2 } from "lucide-react";

export default function AddressForm({
  formData,
  onChange,
  onSubmit,
  onCancel,
  loading,
  error,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 p-3.5 sm:p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3.5"
    >
      <h3 className="text-xs sm:text-sm font-bold text-gray-800">
        নতুন ডেলিভারি ঠিকানা যোগ করুন
      </h3>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">ঠিকানার ধরন</label>
          <select
            name="label"
            value={formData.label}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="বাসা">বাসা</option>
            <option value="অফিস">অফিস</option>
            <option value="দোকান">দোকান</option>
            <option value="অন্যান্য">অন্যান্য</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">প্রাপকের নাম *</label>
          <input
            type="text"
            name="receiverName"
            required
            placeholder="যেমন: মোঃ রহিম উদ্দিন"
            value={formData.receiverName}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">মোবাইল নম্বর *</label>
          <input
            type="tel"
            name="phone"
            required
            placeholder="01XXXXXXXXX"
            value={formData.phone}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">ইউনিয়ন / পৌরসভা *</label>
          <input
            type="text"
            name="union"
            required
            placeholder="যেমন: শিমুলকান্দি বা পৌরসভা"
            value={formData.union}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">গ্রাম / মহল্লা / ওয়ার্ড *</label>
          <input
            type="text"
            name="villageOrWard"
            required
            placeholder="যেমন: মধ্যপাড়া, ওয়ার্ড নং ০৪"
            value={formData.villageOrWard}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">পরিচিত স্থান (Landmark)</label>
          <input
            type="text"
            name="landmark"
            placeholder="যেমন: বড় জামে মসজিদের পাশে"
            value={formData.landmark}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs sm:text-sm text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          name="isDefault"
          checked={formData.isDefault}
          onChange={onChange}
          className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
        />
        এটিকে ডিফল্ট ডেলিভারি ঠিকানা হিসেবে সেট করুন
      </label>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
        >
          বাতিল
        </button>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          ঠিকানা সেভ করুন
        </button>
      </div>
    </form>
  );
}
