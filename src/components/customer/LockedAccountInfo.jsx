import { User, Phone, Mail } from "lucide-react";

export default function LockedAccountInfo({ customer }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 bg-gray-50 p-3.5 rounded-xl border border-gray-200/80">
      <div>
        <label className="block text-[11px] font-semibold text-gray-500 mb-1">
          নিবন্ধিত নাম (লক করা)
        </label>
        <div className="relative">
          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={customer?.name || ""}
            disabled
            className="w-full rounded-lg border border-gray-200 bg-gray-100 text-gray-600 pl-9 pr-3 py-2 text-xs sm:text-sm cursor-not-allowed"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-gray-500 mb-1">
          মোবাইল নম্বর (লক করা)
        </label>
        <div className="relative">
          <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={customer?.phone || "দেওয়া হয়নি"}
            disabled
            className="w-full rounded-lg border border-gray-200 bg-gray-100 text-gray-600 pl-9 pr-3 py-2 text-xs sm:text-sm cursor-not-allowed"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-gray-500 mb-1">
          ইমেইল (লক করা)
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={customer?.email || "দেওয়া হয়নি"}
            disabled
            className="w-full rounded-lg border border-gray-200 bg-gray-100 text-gray-600 pl-9 pr-3 py-2 text-xs sm:text-sm cursor-not-allowed"
          />
        </div>
      </div>
    </div>
  );
}
