'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';

const ROLE_NAMES = {
  super_admin: 'সুপার অ্যাডমিন', admin: 'সুপার অ্যাডমিন',
  division_admin: 'বিভাগীয় অ্যাডমিন', district_admin: 'জেলা অ্যাডমিন',
  upazila_admin: 'উপজেলা অ্যাডমিন', union_admin: 'ইউনিয়ন অ্যাডমিন',
};

export default function RegionalExpenseSection({ initialExpenses, isSuper }) {
  const router = useRouter();
  const [expenses, setExpenses] = useState(initialExpenses || []);
  const [activeTab, setActiveTab] = useState('active');
  const [form, setForm] = useState({ type: 'expense', title: '', amount: '', partyName: '', partyPhone: '', note: '' });
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [printItem, setPrintItem] = useState(null);

  const handleAdd = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      if (data.expense) setExpenses((p) => [data.expense, ...p]);
      setForm({ type: 'expense', title: '', amount: '', partyName: '', partyPhone: '', note: '' });
      alert(data.message);
      router.refresh();
    } catch (err) { alert(err.message); } finally { setLoading(false); }
  };

  const handleStatus = async (expenseId, status) => {
    if (status === 'rejected' && !confirm('নিশ্চিতভাবে বাতিলকৃত তালিকায় পাঠাবেন?')) return;
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expenseId, status }),
      });
      if (!res.ok) throw new Error('আপডেট ব্যর্থ হয়েছে');
      setExpenses((p) => p.map((ex) => (ex._id === expenseId ? { ...ex, status } : ex)));
      router.refresh();
    } catch (err) { alert(err.message); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editingItem, expenseId: editingItem._id, amount: Number(editingItem.amount) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setExpenses((p) => p.map((ex) => (ex._id === editingItem._id ? { ...ex, ...data.expense } : ex)));
      setEditingItem(null);
      router.refresh();
    } catch (err) { alert(err.message); }
  };

  const activeList = expenses.filter((ex) => ex.status !== 'rejected');
  const rejectedList = expenses.filter((ex) => ex.status === 'rejected');
  const displayed = activeTab === 'active' ? activeList : rejectedList;
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-950 text-white px-4 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-bold">আঞ্চলিক আয়-ব্যয় লেজার ও ভাউচার</h2>
          <p className="text-[11px] text-slate-400">সব এন্ট্রি অডিট ও অনুমোদনের জন্য সংরক্ষিত থাকে</p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
          মোট রেকর্ড: {expenses.length.toLocaleString('bn-BD')}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* ইন-অ্যাপ ভাউচার প্রিভিউ ও প্রিন্ট মডাল */}
              {/* ইন-অ্যাপ ভাউচার প্রিভিউ ও প্রিন্ট মডাল (ফোনে ১০০% দৃশ্যমান) */}
        {printItem && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 bg-slate-950/75 z-[9999] flex items-center justify-center p-3 overflow-y-auto print:static print:bg-white print:p-0">
            <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border-2 border-emerald-600 space-y-3.5 my-auto print:shadow-none print:max-w-full">
              <div className="text-center border-b border-dashed border-slate-300 pb-2.5">
                <h3 className="text-lg font-extrabold text-emerald-700">উপজেলা বাজার (Upazila Bazar)</h3>
                <p className="text-xs text-slate-600">অফিশিয়াল স্যালারি ও ব্যয় ভাউচার</p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">✅ অনুমোদিত</span>
              </div>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs">
                {[
                  ['ভাউচার আইডি', `#${printItem._id.slice(-8).toUpperCase()}`],
                  ['তারিখ', new Date(printItem.createdAt || Date.now()).toLocaleDateString('bn-BD')],
                  ['প্রাপক / দাতা', printItem.partyName],
                  ['মোবাইল', printItem.partyPhone || '—'],
                  ['খাতের বিবরণ', printItem.title],
                  ['নোট', printItem.note || '—'],
                  ['এন্ট্রি করেছেন', printItem.creatorName],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 p-2"><span className="text-slate-500 font-semibold">{k}</span><span className="col-span-2 font-medium text-slate-800">{v}</span></div>
                ))}
                <div className="grid grid-cols-3 p-2 bg-emerald-50/50"><span className="font-bold text-slate-700">মোট টাকা</span><span className="col-span-2 font-extrabold text-sm text-emerald-700">৳ {Number(printItem.amount).toLocaleString('bn-BD')} /-</span></div>
              </div>
              <div className="flex justify-between pt-7 text-[11px] text-slate-600">
                <div className="border-t border-slate-400 pt-1 w-28 text-center">প্রাপকের স্বাক্ষর</div>
                <div className="border-t border-slate-400 pt-1 w-36 text-center">অনুমোদনকারী (সুপার অ্যাডমিন)</div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 print:hidden">
                <button type="button" onClick={() => setPrintItem(null)} className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 cursor-pointer">বন্ধ করুন</button>
                <button type="button" onClick={() => window.print()} className="px-4 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">প্রিন্ট / PDF সেভ</button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* এডিট মডাল */}
        {editingItem && (
          <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
            <form onSubmit={handleEdit} className="bg-white rounded-2xl p-4 max-w-md w-full space-y-2.5 shadow-xl border border-slate-200 text-xs">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-2">লেনদেন সম্পাদনা</h3>
              <input type="text" placeholder="খাত" value={editingItem.title} onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" required />
              <input type="text" placeholder="প্রাপক / দাতা" value={editingItem.partyName} onChange={(e) => setEditingItem({ ...editingItem, partyName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" required />
              <input type="number" placeholder="পরিমাণ" value={editingItem.amount} onChange={(e) => setEditingItem({ ...editingItem, amount: e.target.value })} className="w-full px-3 py-2 border rounded-lg" required />
              <input type="text" placeholder="নোট" value={editingItem.note || ''} onChange={(e) => setEditingItem({ ...editingItem, note: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setEditingItem(null)} className="px-3 py-1.5 rounded-lg border text-slate-600">বাতিল</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">সংরক্ষণ</button>
              </div>
            </form>
          </div>
        )}

        {/* নতুন লেনদেন ফর্ম */}
        <form onSubmit={handleAdd} className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg font-semibold">
              <option value="expense">ব্যয় (Expense)</option>
              <option value="income">আয় (Income)</option>
            </select>
            <input type="text" placeholder="খাতের নাম" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="lg:col-span-2 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" required />
            <input type="number" placeholder="পরিমাণ (৳)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" required />
            <input type="text" placeholder="প্রাপক / দাতা" value={form.partyName} onChange={(e) => setForm({ ...form, partyName: e.target.value })} className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" required />
            <input type="text" placeholder="মোবাইল (ঐচ্ছিক)" value={form.partyPhone} onChange={(e) => setForm({ ...form, partyPhone: e.target.value })} className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" placeholder="নোট বা মাধ্যম (যেমন: নগদ, বিকাশ)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
            <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer">
              {loading ? 'সংরক্ষণ হচ্ছে...' : '+ এন্ট্রি যুক্ত করুন'}
            </button>
          </div>
        </form>
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
          {[['active', `সক্রিয় ও পেন্ডিং (${activeList.length.toLocaleString('bn-BD')})`, 'text-emerald-700'], ['rejected', `বাতিলকৃত (${rejectedList.length.toLocaleString('bn-BD')})`, 'text-rose-600']].map(([k, lbl, clr]) => (
            <button key={k} type="button" onClick={() => setActiveTab(k)} className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${activeTab === k ? `bg-white ${clr} shadow-2xs` : 'text-slate-600'}`}>{lbl}</button>
          ))}
        </div>

        <div className="space-y-2">
          {displayed.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed">কোনো লেনদেন নেই</p>
          ) : (
            displayed.map((item) => {
              const isInc = item.type === 'income';
              const st = item.status === 'approved' ? ['অনুমোদিত', 'bg-emerald-50 text-emerald-700 border-emerald-200'] : item.status === 'rejected' ? ['বাতিলকৃত', 'bg-rose-50 text-rose-700 border-rose-200'] : ['পেন্ডিং', 'bg-amber-50 text-amber-700 border-amber-200'];
              return (
                <details key={item._id} className="group bg-white rounded-lg border border-slate-200 overflow-hidden open:border-emerald-300">
                  <summary className="list-none cursor-pointer px-3 py-2 sm:px-4 flex items-center justify-between gap-2 hover:bg-slate-50 select-none [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${isInc ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{isInc ? 'আয়' : 'ব্যয়'}</span>
                        <span className="font-bold text-slate-800 text-xs sm:text-sm truncate">{item.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.partyName}{item.createdAt ? ` • ${new Date(item.createdAt).toLocaleDateString('bn-BD')}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`hidden sm:inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${st[1]}`}>{st[0]}</span>
                      <span className={`font-extrabold text-xs sm:text-sm ${isInc ? 'text-emerald-600' : 'text-rose-600'}`}>{isInc ? '+' : '-'}৳{Number(item.amount).toLocaleString('bn-BD')}</span>
                      <span className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-[8px] transition-transform group-open:rotate-180">▼</span>
                    </div>
                  </summary>

                  <div className="px-3 py-2.5 sm:px-4 bg-slate-50/70 border-t border-slate-100 space-y-2 text-[11px]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-white px-2.5 py-2 rounded-md border border-slate-200/70">
                      <div className="truncate"><span className="text-slate-400">এন্ট্রি: </span><span className="font-bold text-slate-800">{item.creatorName || 'অ্যাডমিন'}</span><span className="text-slate-500"> ({ROLE_NAMES[item.creatorRole] || ''}{item.division ? `, ${item.division}` : ''})</span></div>
                      <div className="truncate"><span className="text-slate-400">প্রাপক: </span><span className="font-bold text-slate-800">{item.partyName}</span>{item.partyPhone && ` • ${item.partyPhone}`}{item.note && ` (${item.note})`}</div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st[1]}`}>{st[0]}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.status === 'approved' && <button type="button" onClick={() => setPrintItem(item)} className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer">প্রিন্ট</button>}
                        {isSuper && item.status !== 'approved' && <button type="button" onClick={() => handleStatus(item._id, 'approved')} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer">অনুমোদন</button>}
                        {isSuper && <button type="button" onClick={() => setEditingItem(item)} className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer">এডিট</button>}
                        {isSuper && item.status !== 'rejected' && <button type="button" onClick={() => handleStatus(item._id, 'rejected')} className="px-2.5 py-1 rounded bg-rose-50 text-rose-600 border border-rose-200 font-semibold cursor-pointer">বাতিল</button>}
                      </div>
                    </div>
                  </div>
                </details>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
