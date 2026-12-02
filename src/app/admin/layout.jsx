import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/adminAuth";
import { ROLE_ROUTES } from "@/utils/roleRedirect";
import SecurityAlertBanner from "@/components/admin/SecurityAlertBanner";
import ImpersonateBanner from "@/components/admin/ImpersonateBanner";
import AdminLogoutButton from "@/components/admin/AdminLogoutButton";
import AdminNavMenu from "@/components/admin/AdminNavMenu";
import NotificationBell from "@/components/NotificationBell";

const ROLE_LABELS = {
  super_admin: "সুপার অ্যাডমিন",
  division_admin: "বিভাগীয় অ্যাডমিন",
  district_admin: "জেলা অ্যাডমিন",
  upazila_admin: "উপজেলা অ্যাডমিন",
  union_admin: "ইউনিয়ন অ্যাডমিন",
  admin: "সেন্ট্রাল অ্যাডমিন",
};

async function ProtectedAdminWrapper({ children }) {
  const admin = await verifyAdmin();
  if (!admin) redirect("/unauthorized");

  const cookieStore = await cookies();
  const isImpersonating = Boolean(cookieStore.get("super_admin_token")?.value);
  const isSuper = admin.role === "super_admin" || admin.role === "admin";
  const areaText = admin.union || admin.upazila || admin.district || admin.division;

  const navItems = [
    { href: ROLE_ROUTES[admin.role] || "/admin", icon: "📊", label: isSuper ? "ওভারভিউ ও রিপোর্ট" : "আমার ড্যাশবোর্ড" },
    { href: "/admin/users", icon: "👥", label: isSuper ? "ইউজার, সেলার ও রাইডার" : "অধীনস্থ অ্যাডমিন ও সেলার" },
    { href: "/admin/orders", icon: "📦", label: isSuper ? "সব অর্ডার মনিটর" : "এলাকার অর্ডারসমূহ" },
    { href: "/admin/products", icon: "🛍️", label: "পণ্য মডারেশন" },
    { href: "/admin/finance", icon: "💰", label: "আয় ও কমিশন হিসাব" },
    { href: "/admin/rider-cash", icon: "🛵", label: "রাইডার ক্যাশ গ্রহণ" },
    { href: "/admin/referral-settings", icon: "🤝", label: "রেফারেল নেটওয়ার্ক" },
        ...(isSuper
      ? [
          { href: "/admin/service-areas", icon: "🗺️", label: "সার্ভিস এরিয়া কন্ট্রোল" },
          { href: "/admin/withdrawals", icon: "💸", label: "পেআউট রিকোয়েস্ট" },
          { href: "/admin/audit-logs", icon: "🕵️", label: "অ্যাক্টিভিটি ও অডিট লগ" },
          { href: "/admin/transactions", icon: "📑", label: "মাস্টার লেনদেন লেজার" },
          { href: "/admin/cashback-settings", icon: "🎁", label: "ক্যাশব্যাক কন্ট্রোল" },
          { href: "/admin/settings", icon: "⚙️", label: "সাইট সেটিংস" },
        ]
      : []),

  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-950 text-white flex-shrink-0 border-b md:border-b-0 md:border-r border-slate-800 shadow-lg z-30">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-2 bg-gradient-to-r from-slate-950 to-slate-900">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-emerald-400 tracking-tight flex items-center gap-1.5">
              🛡️ {ROLE_LABELS[admin.role] || "অ্যাডমিন প্যানেল"}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
              <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                লগইন: <strong className="text-white">{admin.name}</strong>
              </span>
              {areaText && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-800/60 text-emerald-300 truncate max-w-[190px]">
                  📍 {areaText}
                </span>
              )}
            </div>
          </div>
          <NotificationBell />
        </div>

        <AdminNavMenu navItems={navItems} logoutSlot={<AdminLogoutButton />} />
      </aside>

      <main className="flex-1 min-w-0 w-full p-3 sm:p-5 md:p-8 max-w-7xl mx-auto overflow-x-hidden">
        {isImpersonating && <ImpersonateBanner targetName={admin.name} targetRole={admin.role} />}
        <SecurityAlertBanner />
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm font-medium">
          অ্যাডমিন সিকিউরিটি যাচাই হচ্ছে...
        </div>
      }
    >
      <ProtectedAdminWrapper>{children}</ProtectedAdminWrapper>
    </Suspense>
  );
}
