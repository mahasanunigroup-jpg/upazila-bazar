'use client';
import { useState } from 'react';

const STATUS_MAP = {
  admin_verified: ['ভেরিফায়েড', 'bg-emerald-100 text-emerald-800'],
  approved: ['পেইড (Paid)', 'bg-emerald-100 text-emerald-800'],
  seller_approved: ['সেলার স্বাক্ষরিত', 'bg-amber-100 text-amber-800'],
  pending_seller: ['সেলার পেন্ডিং', 'bg-amber-100 text-amber-800'],
  pending: ['অপেক্ষমাণ', 'bg-amber-100 text-amber-800'],
  rejected: ['বাতিল', 'bg-red-100 text-red-800'],
};

export default function AdminTransactionsClient({ transactions, summary }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [viewSignature, setViewSignature] = useState(null);

  const filteredData = transactions.filter((item) => {
    const matchesType = typeFilter === 'ALL' ? true : item.type === typeFilter;
    const q = searchTerm.toLowerCase();
    return (
      matchesType &&
      (item.fromName.toLowerCase().includes(q) ||
        item.toName.toLowerCase().includes(q) ||
        item.reference.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {/* ১. সামারি কার্ডস */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">রাইডার থেকে সেলার (Verified COD)</p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-emerald-600 mt-1">৳{summary.totalCodVerified.toLocaleString()}</h3>
          <p className="text-[11px] text-gray-400 mt-0.5">সেলার সিগনেচার ও অ্যাডমিন ভেরিফায়েড</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">সেলারকে মোট পেআউট (Paid)</p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-indigo-600 mt-1">৳{summary.totalSellerPaid.toLocaleString()}</h3>
          <p className="text-[11px] text-gray-400 mt-0.5">bKash/Nagad/Bank-এ পরিশোধিত</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">সর্বমোট লেনদেন সংখ্যা</p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-800 mt-1">{summary.totalCount} টি</h3>
          <p className="text-[11px] text-gray-400 mt-0.5">সকল রেকর্ড সংরক্ষিত আছে</p>
        </div>
      </div>

      {/* ২. সার্চ ও ফিল্টার বার */}
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row justify-between gap-2.5 pb-3.5 border-b">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['ALL', '📋 সব লেনদেন'],
              ['COD_HANDOVER', '🛵 রাইডার → সেলার (COD)'],
              ['SELLER_PAYOUT', '💸 সেলার উইথড্রয়াল'],
            ].map(([id, lbl]) => (
              <button
                key={id}
                onClick={() => setTypeFilter(id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  typeFilter === id ? 'bg-slate-950 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="রাইডার, সেলারের নাম বা TrxID খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full lg:w-72 border border-gray-300 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>
        {filteredData.length === 0 ? (
          <div className="text-center py-10 text-gray-500 text-xs sm:text-sm">কোনো লেনদেনের তথ্য পাওয়া যায়নি।</div>
        ) : (
          <>
            {/* মোবাইল ও ট্যাবলেট ভিউ (স্ক্রলবার ছাড়া স্লিম কার্ড) */}
            <div className="space-y-2.5 lg:hidden">
              {filteredData.map((item) => {
                const isCod = item.type === 'COD_HANDOVER';
                const [stText, stCls] = STATUS_MAP[item.status] || [item.status, 'bg-gray-100 text-gray-700'];
                return (
                  <div key={item.id} className="p-3 rounded-xl border border-gray-200 bg-white space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isCod ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800'}`}>
                          {isCod ? 'COD হ্যান্ডওভার' : 'সেলার পেআউট'}
                        </span>
                        <span className="text-[11px] text-gray-400">{item.date}</span>
                      </div>
                      <span className="font-extrabold text-sm text-gray-900">৳{item.amount.toLocaleString()}</span>
                    </div>

                    <div className="bg-gray-50 px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-gray-700 font-medium truncate">{item.fromName}</span>
                      <span className="text-gray-400 shrink-0">→</span>
                      <span className="text-emerald-700 font-bold truncate">{item.toName}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-700 truncate">{item.method}</p>
                        <p className="text-gray-500 truncate">{item.reference} • অ্যাডমিন: {item.verifiedBy}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.signature && (
                          <button onClick={() => setViewSignature(item)} className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 font-semibold border cursor-pointer">
                            ✍️ সিগনেচার
                          </button>
                        )}
                        <span className={`px-2 py-0.5 rounded-full font-bold ${stCls}`}>{stText}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ডেস্কটপ টেবিল (আগের ডিজাইন হুবহু অক্ষুণ্ণ) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase">
                    <th className="py-3 px-3">তারিখ ও ধরন</th>
                    <th className="py-3 px-3">কে দিয়েছে (From)</th>
                    <th className="py-3 px-3">কে পেয়েছে (To)</th>
                    <th className="py-3 px-3">পরিমাণ</th>
                    <th className="py-3 px-3">মাধ্যম ও নোট</th>
                    <th className="py-3 px-3">প্রমাণ / সিগনেচার</th>
                    <th className="py-3 px-3">স্ট্যাটাস ও অ্যাডমিন</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {filteredData.map((item) => {
                    const [stText, stCls] = STATUS_MAP[item.status] || [item.status, 'bg-gray-100 text-gray-700'];
                    return (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${item.type === 'COD_HANDOVER' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800'}`}>
                            {item.type === 'COD_HANDOVER' ? 'COD হ্যান্ডওভার' : 'সেলার পেআউট'}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">{item.date}</p>
                        </td>
                        <td className="py-3 px-3 font-medium text-gray-800">{item.fromName}</td>
                        <td className="py-3 px-3 font-semibold text-emerald-700">{item.toName}</td>
                        <td className="py-3 px-3 font-bold text-gray-900 text-base">৳{item.amount.toLocaleString()}</td>
                        <td className="py-3 px-3">
                          <p className="text-xs font-semibold text-gray-700">{item.method}</p>
                          <p className="text-xs text-gray-500">{item.reference}</p>
                        </td>
                        <td className="py-3 px-3">
                          {item.signature ? (
                            <button onClick={() => setViewSignature(item)} className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold px-2.5 py-1 rounded border cursor-pointer">
                              ✍️ সিগনেচার দেখুন
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">প্রযোজ্য নয়</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${stCls}`}>{stText}</span>
                          <p className="text-[11px] text-gray-500 mt-1">অ্যাডমিন: {item.verifiedBy}</p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* সিগনেচার জুম মডাল */}
      {viewSignature && (
        <div onClick={() => setViewSignature(null)} className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl text-center space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-gray-900">সেলার ডিজিটাল সিগনেচার</h3>
            <p className="text-xs text-gray-500">{viewSignature.toName} • ৳{viewSignature.amount.toLocaleString()}</p>
            <div className="border rounded-xl p-3 bg-gray-50">
              <img src={viewSignature.signature} alt="Seller Signature" className="max-h-44 mx-auto object-contain" />
            </div>
            <button onClick={() => setViewSignature(null)} className="w-full py-2 rounded-xl bg-slate-950 text-white text-xs font-bold cursor-pointer">
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
