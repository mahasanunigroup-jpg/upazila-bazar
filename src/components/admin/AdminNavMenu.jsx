"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export default function AdminNavMenu({ navItems = [], logoutSlot }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const activeItem = navItems.find((i) => pathname === i.href) || navItems[0];

  return (
    <>
      {/* মোবাইল টগল বার (< md) */}
      <div className="md:hidden px-3.5 py-2.5 bg-slate-900/90 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-emerald-400 truncate flex items-center gap-1.5">
          <span>{activeItem?.icon}</span>
          <span>{activeItem?.label || "অ্যাডমিন মেনু"}</span>
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0"
        >
          {open ? (
            <>
              <X className="w-3.5 h-3.5 text-rose-400" /> বন্ধ করুন
            </>
          ) : (
            <>
              <Menu className="w-3.5 h-3.5 text-emerald-400" /> সব মেনু
            </>
          )}
        </button>
      </div>

      {/* মেনু লিস্ট: মোবাইলে শুধু open হলে দেখাবে, ডেস্কটপে সবসময় দেখাবে */}
      <nav
        className={`${open ? "grid" : "hidden"} md:flex md:flex-col grid-cols-2 sm:grid-cols-3 gap-1.5 p-2.5 sm:p-4 text-[11px] sm:text-xs md:text-sm bg-slate-950`}
      >
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`px-2 py-2 md:px-3 md:py-2 rounded-xl border transition flex items-center gap-1 md:gap-2 min-w-0 font-medium ${
                isActive
                  ? "bg-emerald-600/20 border-emerald-500/60 text-emerald-300 font-bold"
                  : "bg-slate-900/70 md:bg-transparent border-slate-800/80 md:border-transparent hover:bg-slate-800/90 text-slate-200 hover:text-white"
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="px-2 py-2 md:px-3 md:py-2 rounded-xl border border-slate-800/80 md:border-transparent text-slate-400 hover:text-white hover:bg-slate-800 transition md:mt-4 truncate"
        >
          ← মূল সাইটে ফিরুন
        </Link>

        <div onClick={() => setOpen(false)} className="contents">
          {logoutSlot}
        </div>
      </nav>
    </>
  );
}
