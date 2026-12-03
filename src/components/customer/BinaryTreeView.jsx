"use client";
import { useState } from "react";
import { UserPlus, X, Phone, Calendar, Hash, GitBranch, Wallet, ShoppingBag, MapPin, UserCheck, Info, Crown, Trophy, Medal, Star } from "lucide-react";

const TIERS = {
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
  const t = /গোল্ড|gold/i.test(title) ? TIERS.gold : /সিলভার|silver/i.test(title) ? TIERS.silver : /ব্রোঞ্জ|bronze/i.test(title) ? TIERS.bronze : TIERS.starter;
  return { label: title, cls: t.cls, Icon: t.Icon };
};

const RankTag = ({ badge, pill = false }) => {
  if (!badge?.Icon) return null;
  const Icon = badge.Icon;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${pill ? "rounded-full text-[10px]" : "rounded text-[9px]"} font-extrabold border max-w-full ${badge.cls}`}>
      <Icon className="w-2.5 h-2.5 shrink-0" /> <span className="truncate">{badge.label}</span>
    </span>
  );
};

const Avatar = ({ name, avatar, size = "w-10 h-10" }) =>
  avatar ? <img src={avatar} alt={name} className={`${size} rounded-full object-cover border-2 border-white/80 shadow-2xs mx-auto`} /> : (
    <div className={`${size} rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-sm flex items-center justify-center border-2 border-white/80 shadow-2xs mx-auto`}>
      {name?.charAt(0)?.toUpperCase() || "U"}
    </div>
  );
const ChainColumn = ({ chain = [], label, milestones, onSelect }) =>
  !chain.length ? (
    <div className="min-w-0 w-full flex flex-col items-center justify-center p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 text-center">
      <UserPlus className="w-4 h-4 text-slate-400 mb-1" />
      <span className="text-[10px] sm:text-xs font-bold text-slate-400 truncate w-full">{label} খালি</span>
    </div>
  ) : (
    <div className="min-w-0 w-full flex flex-col items-center">
      {chain.map((m, i) => (
        <div key={m.id} className="min-w-0 w-full flex flex-col items-center">
          {i > 0 && <div className="w-0.5 h-3.5 bg-emerald-400" />}
          <button type="button" onClick={() => onSelect(m)} className="min-w-0 w-full flex flex-col items-center p-2.5 rounded-xl border border-emerald-200 bg-white hover:border-emerald-500 hover:shadow-sm transition text-center cursor-pointer">
            {i === 0 && <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 mb-1">{label}</span>}
            <Avatar name={m.name} avatar={m.avatar} size={i === 0 ? "w-9 h-9" : "w-8 h-8"} />
            <p className="font-bold text-xs text-slate-900 truncate w-full mt-1">{m.name}</p>
            <div className="mt-1 max-w-full"><RankTag badge={getBadge(m, milestones)} /></div>
            <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">বিস্তারিত →</span>
          </button>
        </div>
      ))}
    </div>
  );

export default function BinaryTreeView({ tree, milestones = [] }) {
  const [isOpen, setIsOpen] = useState(true);
  const [selected, setSelected] = useState(null);

  const rootData = { ...tree.root, rightCount: tree.root.rightCount ?? tree.rightChain.length, leftCount: tree.root.leftCount ?? tree.leftChain.length };
  const rootBadge = getBadge(rootData, milestones);
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" }) : "তথ্য নেই");

  return (
    <>
      <div className="w-full bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 shadow-sm overflow-hidden">
        <div className="mb-3.5 border-b border-slate-100 pb-2.5">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">বাইনারি রেফারেল নেটওয়ার্ক ট্রি (ডান → বাম)</h3>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">স্পন্সর কার্ডে ক্লিক করলে ডান-বাম চেইন খুলবে/বন্ধ হবে এবং সদস্যে ক্লিক করলে পূর্ণ হিসাব দেখাবে</p>
        </div>

        <div className="w-full flex flex-col items-center py-1">
                   <div
            onClick={() => setIsOpen(!isOpen)}
            className="w-full max-w-[185px] p-2.5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-center shadow-sm transition cursor-pointer"
          >
            <div className="flex items-center justify-center gap-2">
              <Avatar name={rootData.name} avatar={rootData.avatar} size="w-8 h-8" />
              <div className="text-left min-w-0">
                <p className="text-[9px] text-emerald-100 leading-none">মূল স্পন্সর</p>
                <p className="text-xs font-extrabold truncate mt-0.5">{rootData.name}</p>
                <p className="text-[9px] font-mono text-amber-300 leading-none">{rootData.referralCode}</p>
              </div>
            </div>

            {rootBadge && <div className="mt-1.5 flex justify-center"><RankTag badge={rootBadge} pill /></div>}

            <div className="mt-1.5 pt-1 border-t border-white/20 flex items-center justify-center gap-2 text-[10px] font-bold text-emerald-50">
              <span>ডান: {tree.rightChain.length}</span>
              <span>•</span>
              <span>বাম: {tree.leftChain.length}</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelected({ ...rootData, side: "মূল স্পন্সর (Root)", serialNo: 0 });
              }}
              className="mt-1.5 w-full py-1 px-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Info className="w-3 h-3 shrink-0" /> বিস্তারিত হিসাব
            </button>
          </div>

          {isOpen && (
            <>
              <div className="w-0.5 h-4 bg-emerald-400" />
              <div className="w-1/2 max-w-[190px] h-0.5 bg-emerald-400" />
              <div className="w-1/2 max-w-[190px] flex justify-between">
                <div className="w-0.5 h-4 bg-emerald-400" />
                <div className="w-0.5 h-4 bg-emerald-400" />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-6 w-full max-w-md items-start">
                <ChainColumn chain={tree.rightChain} label="ডান (Right)" milestones={milestones} onSelect={setSelected} />
                <ChainColumn chain={tree.leftChain} label="বাম (Left)" milestones={milestones} onSelect={setSelected} />
              </div>
            </>
          )}
        </div>
      </div>

      {selected && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-3">
          <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-xs">
            <div className="bg-slate-950 p-3.5 text-white flex items-center justify-between">
              <span className="font-bold text-emerald-400">সদস্যের বিস্তারিত তথ্য ও হিসাব</span>
              <button type="button" onClick={() => setSelected(null)} className="p-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-2">
              <div className="text-center border-b border-slate-100 pb-2.5">
                <Avatar name={selected.name} avatar={selected.avatar} size="w-12 h-12" />
                <h4 className="text-sm font-extrabold text-slate-900 mt-1.5">{selected.name}</h4>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">{selected.side}</span>
              </div>
              {[
                [Hash, "রেফারেল কোড", selected.referralCode || "—"],
                [Phone, "মোবাইল", selected.phone || "—"],
                [MapPin, "এলাকা", selected.area || "—"],
                [UserCheck, "স্পন্সর", selected.sponsor || "—"],
                [Calendar, "যোগদান", fmtDate(selected.joinedAt)],
                [GitBranch, "টিম (ডান : বাম)", `${selected.rightCount || 0} : ${selected.leftCount || 0}`],
                [ShoppingBag, "মোট ক্রয়", `৳${Number(selected.totalPurchase || 0).toLocaleString("bn-BD")}`],
                [Wallet, "কমিশন আয়", `৳${Number(selected.commissionEarned || 0).toLocaleString("bn-BD")}`],
              ].map(([Ic, lbl, val]) => (
                <div key={lbl} className="flex items-center justify-between gap-2 py-1 border-b border-slate-50 last:border-0">
                  <span className="text-slate-500 inline-flex items-center gap-1.5"><Ic className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {lbl}</span>
                  <span className="font-bold text-slate-800 text-right truncate max-w-[175px]">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
