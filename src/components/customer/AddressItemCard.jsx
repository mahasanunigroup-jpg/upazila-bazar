import { Home, Phone, CheckCircle2, Trash2 } from "lucide-react";

export default function AddressItemCard({ addr, onSetDefault, onDelete }) {
  return (
    <div
      className={`p-3.5 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
        addr.isDefault
          ? "border-emerald-500 bg-emerald-50/40"
          : "border-gray-200 bg-white hover:border-gray-300"
      }`}
    >
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-800">
            <Home className="w-3 h-3" /> {addr.label}
          </span>
          <span className="font-bold text-xs sm:text-sm text-gray-900">
            {addr.receiverName}
          </span>
          {addr.isDefault && (
            <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" /> ডিফল্ট
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm text-gray-700">
          {addr.villageOrWard}, {addr.union}
          {addr.landmark && <span className="text-gray-500"> ({addr.landmark})</span>}
        </p>

        <p className="text-[11px] sm:text-xs text-gray-500 flex items-center gap-1">
          <Phone className="w-3 h-3" /> {addr.phone}
        </p>
      </div>

      {/* অ্যাকশন বাটনসমূহ */}
      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        {!addr.isDefault && (
          <button
            type="button"
            onClick={() => onSetDefault(addr._id)}
            className="text-[11px] sm:text-xs font-semibold text-emerald-600 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg border border-emerald-200 hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            ডিফল্ট করুন
          </button>
        )}

        <button
          type="button"
          onClick={() => onDelete(addr._id)}
          title="ঠিকানা মুছে ফেলুন"
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
