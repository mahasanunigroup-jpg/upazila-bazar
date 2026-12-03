'use client';

import { useState } from 'react';

export default function AdminWithdrawalsClient({ initialWithdrawals }) {
  const [withdrawals, setWithdrawals] = useState(initialWithdrawals);
  const [filter, setFilter] = useState('pending');
  const [selectedItem, setSelectedItem] = useState(null);
  const [trxId, setTrxId] = useState('');
  const [loadingId, setLoadingId] = useState(null);

  const filteredList = withdrawals.filter((item) => (filter === 'all' ? true : item.status === filter));

  const handleAction = async (withdrawalId, action, transactionId = '') => {
    setLoadingId(withdrawalId);
    try {
      const res = await fetch('/api/admin/withdrawals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withdrawalId, action, transactionId }),
      });
      const result = await res.json();
      if (result.success) {
        setWithdrawals((prev) =>
          prev.map((item) =>
            item._id === withdrawalId
              ? { ...item, status: action === 'approve' ? 'approved' : 'rejected', transactionId: action === 'approve' ? transactionId : item.transactionId }
              : item
          )
        );
        setSelectedItem(null);
        setTrxId('');
        alert(result.message);
      } else {
        alert(result.message || 'সমস্যা হয়েছে।');
      }
    } catch {
      alert('সার্ভার এরর হয়েছে।');
    } finally {
      setLoadingId(null);
    }
  };

  const renderBadge = (item) => {
    if (item.status === 'pending') return <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">অপেক্ষমাণ</span>;
    if (item.status === 'approved') return <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">পেইড (Paid)</span>;
    return <span className="bg-red-100 text-red-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">বাতিল ও রিফান্ডেড</span>;
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5 sm:p-6">
      {/* মোবাইল ২x২ গ্রিড এবং ডেস্কটপে এক লাইনের ফিল্টার ট্যাব */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 border-b pb-3.5 mb-4">
        {[
          { id: 'pending', label: '⏳ অপেক্ষমাণ (Pending)' },
          { id: 'approved', label: '✅ অনুমোদিত (Approved)' },
          { id: 'rejected', label: '❌ বাতিল (Rejected)' },
          { id: 'all', label: '📋 সব রিকোয়েস্ট' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              filter === tab.id ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredList.length === 0 ? (
        <div className="text-center py-10 text-gray-500 text-xs sm:text-sm">এই ক্যাটাগরিতে কোনো উইথড্রয়াল রিকোয়েস্ট পাওয়া যায়নি।</div>
      ) : (
        <>
          {/* ১. মোবাইল ভিউ (স্ক্রলবার ছাড়া ক্লিন কার্ড) */}
          <div className="space-y-2.5 md:hidden">
            {filteredList.map((item) => (
              <div key={item._id} className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-gray-900 truncate">{item.sellerId}</p>
                    <p className="text-[11px] text-gray-500">{item.createdAt}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-base text-gray-900">৳{item.amount.toLocaleString()}</p>
                    {renderBadge(item)}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 text-xs">
                  <div className="min-w-0">
                    <span className="bg-gray-100 text-gray-800 font-bold px-2 py-0.5 rounded mr-1.5">{item.method}</span>
                    <span className="text-gray-700 font-medium">{item.accountDetails}</span>
                    {item.status === 'approved' && item.transactionId && (
                      <p className="text-[11px] font-mono text-emerald-700 mt-1">Trx: {item.transactionId}</p>
                    )}
                  </div>

                  {item.status === 'pending' && (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        disabled={loadingId === item._id}
                        onClick={() => { setSelectedItem(item); setTrxId(''); }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        disabled={loadingId === item._id}
                        onClick={() => confirm('আপনি কি নিশ্চিতভাবে এটি বাতিল করে টাকা ফেরত দিতে চান?') && handleAction(item._id, 'reject')}
                        className="bg-red-50 text-red-600 border border-red-200 text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* ২. ডেস্কটপ টেবিল (আগের ডিজাইন হুবহু অক্ষুণ্ণ) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-gray-50 text-xs text-gray-500 uppercase">
                  <th className="py-3 px-4">তারিখ ও সেলার</th>
                  <th className="py-3 px-4">পেমেন্ট মাধ্যম ও নম্বর</th>
                  <th className="py-3 px-4">পরিমাণ</th>
                  <th className="py-3 px-4">স্ট্যাটাস / TrxID</th>
                  <th className="py-3 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {filteredList.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-900">{item.sellerId}</p>
                      <p className="text-xs text-gray-500">{item.createdAt}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block bg-gray-100 text-gray-800 text-xs font-bold px-2 py-0.5 rounded">{item.method}</span>
                      <p className="text-xs text-gray-600 mt-1">{item.accountDetails}</p>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 text-base">৳{item.amount.toLocaleString()}</td>
                    <td className="py-3.5 px-4">
                      {renderBadge(item)}
                      {item.status === 'approved' && <p className="text-xs font-mono text-gray-600 mt-1">Trx: {item.transactionId}</p>}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {item.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <button disabled={loadingId === item._id} onClick={() => { setSelectedItem(item); setTrxId(''); }} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
                            Approve
                          </button>
                          <button disabled={loadingId === item._id} onClick={() => confirm('আপনি কি নিশ্চিতভাবে এই রিকোয়েস্টটি বাতিল করে টাকা সেলারকে ফেরত দিতে চান?') && handleAction(item._id, 'reject')} className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">সম্পন্ন</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Approve করার জন্য TrxID ইনপুট মডাল */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl">
            <h3 className="text-base sm:text-lg font-bold text-gray-900">পেআউট অনুমোদন (Approve)</h3>
            <p className="text-xs text-gray-600 mt-1">
              <strong>{selectedItem.method}</strong> ({selectedItem.accountDetails}) নম্বরে <strong>৳{selectedItem.amount}</strong> পাঠানোর পর নিচে Transaction ID দিন।
            </p>
            <div className="mt-4">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Transaction ID (TrxID) *</label>
              <input type="text" placeholder="যেমন: BKH89A72XC" value={trxId} onChange={(e) => setTrxId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500" />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setSelectedItem(null)} className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer">বন্ধ করুন</button>
              <button disabled={!trxId.trim() || loadingId === selectedItem._id} onClick={() => handleAction(selectedItem._id, 'approve', trxId.trim())} className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer">
                নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
