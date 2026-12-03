'use client';
import { useState } from 'react';

const STATUS_UI = {
  seller_approved: ['সেলার স্বাক্ষরিত', 'bg-blue-100 text-blue-800'],
  admin_verified: ['ভেরিফায়েড ও মাইনাসকৃত', 'bg-emerald-100 text-emerald-800'],
  pending_seller: ['সেলার পেন্ডিং', 'bg-amber-100 text-amber-800'],
  rejected: ['বাতিল', 'bg-rose-100 text-rose-800'],
};

export default function AdminRiderCashClient({ initialHandovers, adminName }) {
  const [handovers, setHandovers] = useState(initialHandovers || []);
  const [filter, setFilter] = useState('seller_approved');
  const [loadingId, setLoadingId] = useState(null);

  const filteredList = handovers.filter((item) => (filter === 'all' ? true : item.status === filter));

  const handleAdminVerify = async (handoverId, action) => {
    setLoadingId(handoverId);
    try {
      const res = await fetch('/api/rider/cash-handover', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handoverId, action, adminName }),
      });
      const result = await res.json();
      if (result.success) {
        setHandovers((prev) =>
          prev.map((item) =>
            item._id === handoverId
              ? { ...item, status: action === 'admin_verify' ? 'admin_verified' : 'rejected', verifiedByAdmin: adminName }
              : item
          )
        );
      }
      alert(result.message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5 sm:p-5 space-y-4">
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 border-b pb-3.5">
        {[
          ['seller_approved', '✍️ সেলার অ্যাপ্রুভড'],
          ['pending_seller', '⏳ সিগনেচার বাকি'],
          ['admin_verified', '✅ ভেরিফায়েড'],
          ['all', '📋 সব রিকোয়েস্ট'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              filter === id ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filteredList.length === 0 ? (
        <p className="text-center py-8 text-xs sm:text-sm text-gray-400 bg-gray-50 rounded-xl border border-dashed">কোনো হ্যান্ডওভার রিকোয়েস্ট নেই।</p>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
          {filteredList.map((item) => {
            const [stText, stCls] = STATUS_UI[item.status] || [item.status, 'bg-gray-100 text-gray-700'];
            return (
              <div key={item._id} className="p-3 sm:px-4 hover:bg-gray-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900 truncate">রাইডার: {item.riderName}</p>
                  <p className="text-xs text-emerald-700 font-medium truncate">সেলার: {item.sellerName || 'অফিস / অ্যাডমিন'} • <span className="text-gray-400">{item.createdAt}</span></p>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                  {item.sellerSignature ? (
                    <img src={item.sellerSignature} alt="Signature" className="h-9 w-20 object-contain border rounded bg-gray-50 p-0.5" />
                  ) : (
                    <span className="text-[11px] text-gray-400">সিগনেচার নেই</span>
                  )}

                  <span className="font-extrabold text-gray-900">৳{item.amount.toLocaleString()}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${stCls}`}>{stText}</span>

                  {item.status === 'seller_approved' && (
                    <div className="flex gap-1.5">
                      <button
                        disabled={loadingId === item._id}
                        onClick={() => confirm('সিগনেচার যাচাই করে রাইডারের ব্যালেন্স থেকে টাকা মাইনাস করতে চান?') && handleAdminVerify(item._id, 'admin_verify')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1 rounded-lg cursor-pointer"
                      >
                        Approve & মাইনাস
                      </button>
                      <button
                        disabled={loadingId === item._id}
                        onClick={() => handleAdminVerify(item._id, 'reject')}
                        className="bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold px-2.5 py-1 rounded-lg cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
