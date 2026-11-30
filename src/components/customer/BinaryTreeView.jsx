"use client";
import { useState } from "react";
import { UserPlus, X, Phone, Calendar, Hash, GitBranch, Wallet } from "lucide-react";

function AvatarBadge({ name, avatar, size = "w-10 h-10" }) {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`${size} rounded-full object-cover border-2 border-emerald-200 mx-auto`}
      />
    );
  }
  return (
    <div
      className={`${size} rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-sm flex items-center justify-center border-2 border-emerald-200 mx-auto`}
    >
      {name?.charAt(0)?.toUpperCase() || "U"}
    </div>
  );
}

function ChainColumn({ chain = [], label, onSelectMember }) {
  if (chain.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 text-center w-[135px] sm:w-[160px]">
        <UserPlus className="w-5 h-5 text-gray-400 mb-1" />
        <span className="text-[11px] font-bold text-gray-400">{label} খালি</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      {chain.map((member, index) => (
        <div key={member.id} className="flex flex-col items-center">
          {index > 0 && <div className="w-0.5 h-4 bg-emerald-400" />}

          <button
            type="button"
            onClick={() => onSelectMember(member)}
            className="flex flex-col items-center p-3 sm:p-3.5 rounded-xl border border-emerald-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/40 hover:shadow-sm transition text-center w-[135px] sm:w-[160px] cursor-pointer"
          >
            {index === 0 && (
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 mb-1.5">
                {label}
              </span>
            )}
            <AvatarBadge
              name={member.name}
              avatar={member.avatar}
              size={index === 0 ? "w-10 h-10" : "w-9 h-9"}
            />
            <p className="font-bold text-xs sm:text-sm text-gray-900 truncate w-full mt-1.5">
              {member.name}
            </p>
            <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">
              বিস্তারিত দেখুন
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

export default function BinaryTreeView({ tree }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  const formatDate = (iso) => {
    if (!iso) return "তথ্য নেই";
    return new Date(iso).toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-2xs overflow-x-auto">
        <div className="mb-4 border-b border-gray-100 pb-3">
          <h3 className="text-sm sm:text-base font-bold text-gray-900">
            বাইনারি রেফারেল নেটওয়ার্ক ট্রি (ডান → বাম)
          </h3>
          <p className="text-xs text-gray-500">
            আপনার কার্ডে ক্লিক করলে ডান ও বাম পাশের সব সদস্য সিরিয়ালে দেখাবে এবং যেকোনো সদস্যে ক্লিক করলে বিস্তারিত তথ্য দেখাবে
          </p>
        </div>

        <div className="min-w-[330px] flex flex-col items-center py-2">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="px-6 py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-center shadow-sm transition cursor-pointer"
          >
            <AvatarBadge name={tree.root.name} avatar={tree.root.avatar} size="w-11 h-11" />
            <p className="text-[10px] text-emerald-100 font-semibold mt-1.5">আপনি (স্পন্সর)</p>
            <p className="text-sm font-extrabold">{tree.root.name}</p>
            <p className="text-[10px] font-mono text-amber-300">{tree.root.referralCode}</p>

            <div className="mt-2 pt-1.5 border-t border-emerald-500/40 flex items-center justify-center gap-3 text-[11px] font-bold text-emerald-50">
              <span>ডান: {tree.rightChain.length}</span>
              <span className="text-emerald-300">•</span>
              <span>বাম: {tree.leftChain.length}</span>
            </div>
          </button>
          {isOpen && (
            <>
              <div className="w-0.5 h-5 bg-emerald-400" />
              <div className="w-1/2 max-w-[210px] h-0.5 bg-emerald-400" />
              <div className="w-1/2 max-w-[210px] flex justify-between">
                <div className="w-0.5 h-5 bg-emerald-400" />
                <div className="w-0.5 h-5 bg-emerald-400" />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:gap-10 items-start">
                <ChainColumn
                  chain={tree.rightChain}
                  label="ডান (Right)"
                  onSelectMember={setSelectedMember}
                />
                <ChainColumn
                  chain={tree.leftChain}
                  label="বাম (Left)"
                  onSelectMember={setSelectedMember}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* সদস্যের বিস্তারিত তথ্য দেখানোর মডাল */}
      {selectedMember && (
        <div
          onClick={() => setSelectedMember(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-sm rounded-2xl border border-gray-100 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            {/* মডাল হেডার */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                সদস্যের বিস্তারিত তথ্য
              </span>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* প্রোফাইল অংশ */}
            <div className="p-5">
              <div className="flex flex-col items-center text-center border-b border-gray-100 pb-4">
                <AvatarBadge
                  name={selectedMember.name}
                  avatar={selectedMember.avatar}
                  size="w-16 h-16"
                />
                <h4 className="text-base font-extrabold text-gray-900 mt-2.5">
                  {selectedMember.name}
                </h4>
                <span className="mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selectedMember.side} • সিরিয়াল #{selectedMember.serialNo}
                </span>
              </div>

              {/* তার থেকে অর্জিত কমিশন হাইলাইট কার্ড */}
              <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-800">
                      তার থেকে আপনার কমিশন আয়
                    </p>
                    <p className="text-[10px] text-emerald-600">
                      সফল ডেলিভারি অর্ডার: {selectedMember.deliveredOrders || 0}টি
                    </p>
                  </div>
                </div>
                <span className="text-base sm:text-lg font-extrabold text-emerald-700">
                  ৳{Number(selectedMember.commissionEarned || 0).toLocaleString("bn-BD")}
                </span>
              </div>

              {/* তথ্যের তালিকা */}
              <div className="mt-3 space-y-2 text-xs sm:text-sm">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50">
                  <span className="flex items-center gap-2 text-gray-500 font-medium">
                    <Hash className="w-4 h-4 text-emerald-600" />
                    রেফারেল আইডি
                  </span>
                  <span className="font-mono font-bold text-gray-900">
                    {selectedMember.referralCode || "নেই"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50">
                  <span className="flex items-center gap-2 text-gray-500 font-medium">
                    <Phone className="w-4 h-4 text-emerald-600" />
                    মোবাইল নম্বর
                  </span>
                  <span className="font-bold text-gray-900">
                    {selectedMember.phone || "তথ্য নেই"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50">
                  <span className="flex items-center gap-2 text-gray-500 font-medium">
                    <GitBranch className="w-4 h-4 text-emerald-600" />
                    নিজস্ব টিম (ডান / বাম)
                  </span>
                  <span className="font-bold text-emerald-700">
                    ডান: {selectedMember.rightCount} • বাম: {selectedMember.leftCount}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50">
                  <span className="flex items-center gap-2 text-gray-500 font-medium">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    যোগদানের তারিখ
                  </span>
                  <span className="font-semibold text-gray-800">
                    {formatDate(selectedMember.joinedAt)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="mt-4 w-full py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
