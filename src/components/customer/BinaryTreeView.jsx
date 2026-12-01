"use client";
import { useState } from "react";
import { UserPlus, X, Phone, Calendar, Hash, GitBranch, Wallet, ShoppingBag, MapPin, UserCheck, Info, Crown, Trophy, Medal, Star } from "lucide-react";

const TIER_MAP = {
  gold: { cls: "bg-yellow-200 text-yellow-950 border-yellow-500", Icon: Crown },
  silver: { cls: "bg-slate-200 text-slate-900 border-slate-400", Icon: Trophy },
  bronze: { cls: "bg-orange-200 text-orange-950 border-orange-400", Icon: Medal },
  starter: { cls: "bg-sky-100 text-sky-900 border-sky-300", Icon: Star },
};

const getBadge = (m, milestones = []) => {
  const pairs = Math.min(m?.rightCount || 0, m?.leftCount || 0);
  const sorted = [...milestones].filter((x) => x.pairCount > 0).sort((a, b) => a.pairCount - b.pairCount);
  const idx = sorted.map((x) => pairs >= x.pairCount).lastIndexOf(true);
  if (idx < 0) return null;
  const title = sorted[idx].title || "";
  const tier = /গোল্ড|gold/i.test(title) ? TIER_MAP.gold : /সিলভার|silver/i.test(title) ? TIER_MAP.silver : /ব্রোঞ্জ|bronze/i.test(title) ? TIER_MAP.bronze : TIER_MAP.starter;
  return { label: title, cls: tier.cls, Icon: tier.Icon };
};

const RankTag = ({ badge, pill = false }) => {
  if (!badge?.Icon) return null;
  const Icon = badge.Icon;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${pill ? "rounded-full text-[10px]" : "rounded text-[9px]"} font-extrabold border ${badge.cls}`}>
      <Icon className="w-3 h-3" /> {badge.label}
    </span>
  );
};


const Avatar = ({ name, avatar, size = "w-10 h-10" }) =>
  avatar ? <img src={avatar} alt={name} className={`${size} rounded-full object-cover border-2 border-emerald-200 mx-auto`} /> : (
    <div className={`${size} rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-sm flex items-center justify-center border-2 border-emerald-200 mx-auto`}>
      {name?.charAt(0)?.toUpperCase() || "U"}
    </div>
  );

const ChainColumn = ({ chain = [], label, milestones, onSelect }) =>
  !chain.length ? (
    <div className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 text-center w-[135px] sm:w-[160px]">
      <UserPlus className="w-5 h-5 text-gray-400 mb-1" />
      <span className="text-[11px] font-bold text-gray-400">{label} খালি</span>
    </div>
  ) : (
    <div className="flex flex-col items-center">
      {chain.map((m, i) => (
        <div key={m.id} className="flex flex-col items-center">
          {i > 0 && <div className="w-0.5 h-4 bg-emerald-400" />}
          <button type="button" onClick={() => onSelect(m)} className="flex flex-col items-center p-3 rounded-xl border border-emerald-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/40 transition text-center w-[135px] sm:w-[160px] cursor-pointer">
            {i === 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 mb-1.5">{label}</span>}
            <Avatar name={m.name} avatar={m.avatar} size={i === 0 ? "w-10 h-10" : "w-9 h-9"} />
            <p className="font-bold text-xs sm:text-sm text-gray-900 truncate w-full mt-1.5">{m.name}</p>
            <div className="mt-1"><RankTag badge={getBadge(m, milestones)} /></div>
            <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">বিস্তারিত দেখুন</span>
          </button>
        </div>
      ))}
    </div>
  );
export default function BinaryTreeView({ tree, milestones = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const rootData = { ...tree.root, rightCount: tree.root.rightCount ?? tree.rightChain.length, leftCount: tree.root.leftCount ?? tree.leftChain.length };
  const rootBadge = getBadge(rootData, milestones);
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" }) : "তথ্য নেই");

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-2xs overflow-x-auto">
        <div className="mb-4 border-b border-gray-100 pb-3">
          <h3 className="text-sm sm:text-base font-bold text-gray-900">বাইনারি রেফারেল নেটওয়ার্ক ট্রি (ডান → বাম)</h3>
          <p className="text-xs text-gray-500">স্পন্সর কার্ডে ক্লিক করলে ডান ও বাম চেইন খুলবে এবং <strong>“বিস্তারিত তথ্য ও হিসাব”</strong> বা সদস্যে ক্লিক করলে সম্পূর্ণ হিসাব দেখাবে</p>
        </div>

        <div className="min-w-[330px] flex flex-col items-center py-2">
          <div onClick={() => setIsOpen(!isOpen)} className="px-6 py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-center shadow-sm transition cursor-pointer">
            <Avatar name={rootData.name} avatar={rootData.avatar} size="w-11 h-11" />
            <p className="text-[10px] text-emerald-100 font-semibold mt-1.5">আপনি (স্পন্সর)</p>
            <p className="text-sm font-extrabold">{rootData.name}</p>
            <p className="text-[10px] font-mono text-amber-300">{rootData.referralCode}</p>
            {rootBadge && <div className="mt-1.5 flex justify-center"><RankTag badge={rootBadge} pill /></div>}

            <div className="mt-2 pt-1.5 border-t border-emerald-500/40 flex items-center justify-center gap-3 text-[11px] font-bold text-emerald-50">
              <span>ডান: {tree.rightChain.length}</span>
              <span className="text-emerald-300">•</span>
              <span>বাম: {tree.leftChain.length}</span>
            </div>

            <button type="button" onClick={(e) => { e.stopPropagation(); setSelected({ ...rootData, side: "মূল স্পন্সর (Root)", serialNo: 0 }); }} className="mt-2.5 w-full py-1 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
              <Info className="w-3 h-3" /> বিস্তারিত তথ্য ও হিসাব
            </button>
          </div>

          {isOpen && (
            <>
              <div className="w-0.5 h-5 bg-emerald-400" />
              <div className="w-1/2 max-w-[210px] h-0.5 bg-emerald-400" />
              <div className="w-1/2 max-w-[210px] flex justify-between">
                <div className="w-0.5 h-5 bg-emerald-400" />
                <div className="w-0.5 h-5 bg-emerald-400" />
              </div>
              <div className="grid grid-cols-2 gap-4 sm:gap-10 items-start">
                <ChainColumn chain={tree.rightChain} label="ডান (Right)" milestones={milestones} onSelect={setSelected} />
                <ChainColumn chain={tree.leftChain} label="বাম (Left)" milestones={milestones} onSelect={setSelected} />
              </div>
            </>
          )}
        </div>
      </div>

      {selected && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-sm rounded-2xl border border-gray-100 shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">সদস্যের বিস্তারিত তথ্য ও হিসাব</span>
              <button type="button" onClick={() => setSelected(null)} className="p-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 text-xs">
              <div className="flex flex-col items-center text-center border-b border-gray-100 pb-3">
                <Avatar name={selected.name} avatar={selected.avatar} size="w-14 h-14" />
                <div className="flex items-center justify-center gap-1.5 flex-wrap mt-2">
                  <h4 className="text-base font-extrabold text-gray-900">{selected.name}</h4>
                  <RankTag badge={getBadge(selected, milestones)} pill />
                </div>
                <span className="mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selected.side} {selected.serialNo > 0 ? `• সিরিয়াল #${selected.serialNo}` : ""}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200">
                  <div className="flex items-center gap-1 text-blue-700 font-semibold text-[10px]"><ShoppingBag className="w-3.5 h-3.5" /> মোট প্রোডাক্ট ক্রয়</div>
                  <p className="text-sm sm:text-base font-extrabold text-blue-900 mt-1">৳{Number(selected.totalPurchase || 0).toLocaleString("bn-BD")}</p>
                  <p className="text-[10px] text-blue-600">ডেলিভারড: {selected.deliveredOrders || 0}টি অর্ডার</p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200">
                  <div className="flex items-center gap-1 text-emerald-700 font-semibold text-[10px]"><Wallet className="w-3.5 h-3.5" /> রেফারার কমিশন ({selected.commissionPercent || 0}%)</div>
                  <p className="text-sm sm:text-base font-extrabold text-emerald-800 mt-1">৳{Number(selected.sponsorWillGet ?? selected.commissionEarned ?? 0).toLocaleString("bn-BD")}</p>
                  <p className="text-[10px] text-emerald-600">জমা হয়েছে: ৳{Number(selected.commissionEarned || 0).toLocaleString("bn-BD")}</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
                <div className="flex justify-between"><span className="text-slate-500 flex items-center gap-1"><Hash className="w-3.5 h-3.5" /> রেফারেল কোড</span><span className="font-mono font-bold text-slate-900">{selected.referralCode || "নেই"}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> মোবাইল নম্বর</span><span className="font-mono font-bold text-slate-900">{selected.phone || "নেই"}</span></div>
                {selected.sponsor && <div className="flex justify-between"><span className="text-slate-500 flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> রেফারার</span><span className="font-bold text-emerald-700">{selected.sponsor}</span></div>}
                <div className="flex justify-between"><span className="text-slate-500 flex items-center gap-1"><GitBranch className="w-3.5 h-3.5" /> নিজস্ব নেটওয়ার্ক</span><span className="font-bold text-slate-800">ডান: {selected.rightCount || 0} • বাম: {selected.leftCount || 0}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> যোগদান</span><span className="font-semibold text-slate-800">{fmtDate(selected.joinedAt)}</span></div>
                {selected.area && (
                  <div className="pt-1 border-t border-slate-200/70">
                    <span className="text-slate-400 flex items-center gap-1 text-[10px]"><MapPin className="w-3 h-3" /> ঠিকানা</span>
                    <p className="font-medium text-slate-700 mt-0.5">{selected.area}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
