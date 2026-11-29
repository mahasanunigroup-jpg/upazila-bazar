"use client";
import { useState } from "react";
import { UserPlus, ChevronDown, ChevronUp } from "lucide-react";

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

function ChainColumn({ chain = [], label }) {
  const [expanded, setExpanded] = useState(false);
  const firstMember = chain[0];
  const restMembers = chain.slice(1);

  if (!firstMember) {
    return (
      <div className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 text-center w-[135px] sm:w-[160px]">
        <UserPlus className="w-5 h-5 text-gray-400 mb-1" />
        <span className="text-[11px] font-bold text-gray-400">{label} খালি</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      {/* ১ম সদস্য কার্ড */}
      <div
        onClick={() => restMembers.length > 0 && setExpanded(!expanded)}
        className={`flex flex-col items-center p-3.5 rounded-xl border transition text-center w-[135px] sm:w-[160px] ${
          restMembers.length > 0 ? "cursor-pointer hover:border-emerald-400" : ""
        } ${
          expanded
            ? "border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-500/20 shadow-sm"
            : "border-emerald-200 bg-white shadow-2xs"
        }`}
      >
        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 mb-1.5">
          {label}
        </span>
        <AvatarBadge name={firstMember.name} avatar={firstMember.avatar} />
        <p className="font-bold text-xs sm:text-sm text-gray-900 truncate w-full mt-2">
          {firstMember.name}
        </p>

        {restMembers.length > 0 && (
          <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
            +{restMembers.length} জন {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </span>
        )}
      </div>

      {/* ক্লিক করলে সিরিয়ালে একটার নিচে আরেকটা দেখাবে */}
      {expanded &&
        restMembers.map((member) => (
          <div key={member.id} className="flex flex-col items-center">
            <div className="w-0.5 h-4 bg-emerald-400" />
            <div className="flex flex-col items-center p-3 rounded-xl border border-emerald-200 bg-white shadow-2xs text-center w-[135px] sm:w-[160px]">
              <AvatarBadge name={member.name} avatar={member.avatar} size="w-9 h-9" />
              <p className="font-bold text-xs sm:text-sm text-gray-900 truncate w-full mt-1.5">
                {member.name}
              </p>
            </div>
          </div>
        ))}
    </div>
  );
}

export default function BinaryTreeView({ tree }) {
  const [showLevel1, setShowLevel1] = useState(true);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-2xs overflow-x-auto">
      <div className="mb-4 border-b border-gray-100 pb-3">
        <h3 className="text-sm sm:text-base font-bold text-gray-900">
          বাইনারি রেফারেল নেটওয়ার্ক ট্রি (ডান → বাম)
        </h3>
        <p className="text-xs text-gray-500">
          ডান বা বাম কার্ডে ক্লিক করলে সিরিয়ালে একটার নিচে আরেকটা সদস্য দেখাবে
        </p>
      </div>

      <div className="min-w-[330px] flex flex-col items-center py-2">
        <button
          type="button"
          onClick={() => setShowLevel1(!showLevel1)}
          className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-center shadow-sm transition cursor-pointer"
        >
          <AvatarBadge name={tree.root.name} avatar={tree.root.avatar} size="w-11 h-11" />
          <p className="text-[10px] text-emerald-100 font-semibold mt-1">আপনি (স্পন্সর)</p>
          <p className="text-sm font-extrabold">{tree.root.name}</p>
          <p className="text-[10px] font-mono text-amber-300">{tree.root.referralCode}</p>
          <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] text-emerald-100">
            {showLevel1 ? <>ডান-বাম লুকান <ChevronUp className="w-3 h-3" /></> : <>ডান-বাম দেখুন <ChevronDown className="w-3 h-3" /></>}
          </span>
        </button>

        {showLevel1 && (
          <>
            <div className="w-0.5 h-5 bg-emerald-400" />
            <div className="w-1/2 max-w-[210px] h-0.5 bg-emerald-400" />
            <div className="w-1/2 max-w-[210px] flex justify-between">
              <div className="w-0.5 h-5 bg-emerald-400" />
              <div className="w-0.5 h-5 bg-emerald-400" />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-10 items-start">
              <ChainColumn chain={tree.rightChain} label="ডান (Right)" />
              <ChainColumn chain={tree.leftChain} label="বাম (Left)" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
