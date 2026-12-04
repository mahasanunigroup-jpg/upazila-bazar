import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { jwtVerify } from "jose";
import mongoose from "mongoose";
import Link from "next/link";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Product from "@/models/Product";
import Order from "@/models/Order";
import Setting from "@/models/Setting";
import SellerOverviewCards from "@/components/seller/SellerOverviewCards";
import SellerCategorySummary from "@/components/seller/SellerCategorySummary";
import SellerRecentActivity from "@/components/seller/SellerRecentActivity";
import Pusher from "pusher";

export const metadata = { title: "সেলার ড্যাশবোর্ড | উপজেলা বাজার" };

const fmtMins = (m) =>
  m >= 60 ? `${Math.floor(m / 60)} ঘণ্টা ${m % 60} মিনিট` : `${m} মিনিট`;

const checkInTime = (openT, closeT, nowT) =>
  Boolean(
    openT &&
    closeT &&
    (openT <= closeT
      ? nowT >= openT && nowT <= closeT
      : nowT >= openT || nowT <= closeT),
  );
const pusherServer = process.env.PUSHER_APP_ID
  ? new Pusher({
      appId: process.env.PUSHER_APP_ID,
      key: process.env.PUSHER_KEY,
      secret: process.env.PUSHER_SECRET,
      cluster: process.env.PUSHER_CLUSTER || "ap2",
      useTLS: true,
    })
  : null;

async function getAuth() {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET),
    );
    return payload.role === "seller" || payload.role === "admin"
      ? payload
      : null;
  } catch {
    return null;
  }
}

async function toggleShopAction() {
  "use server";
  const auth = await getAuth();
  if (!auth) return;
  await connectDB();
  const user = await User.findById(auth.userId || auth.id);
  if (!user) return;

  const now = new Date();
  const nextOpen = !(user.isShopOpen ?? true);

  if (nextOpen) {
    user.shopLastOpenedAt = now;
  } else if (user.shopLastOpenedAt) {
    const mins = Math.max(
      1,
      Math.round((now - new Date(user.shopLastOpenedAt)) / 60000),
    );
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
    }).format(now);
    const idx = user.shopLogs.findIndex((l) => l.date === today);
    if (idx > -1) {
      user.shopLogs[idx].durationMinutes += mins;
      user.shopLogs[idx].closedAt = now;
    } else {
      user.shopLogs = [
        {
          date: today,
          openedAt: user.shopLastOpenedAt,
          closedAt: now,
          durationMinutes: mins,
        },
        ...user.shopLogs,
      ].slice(0, 60);
    }
    user.shopLastOpenedAt = null;
  }

  user.isShopOpen = nextOpen;
  if (!nextOpen) user.autoSchedule = false;
  await user.save();

  await pusherServer?.trigger("shops-channel", "shop-status-changed", {
    sellerId: String(user._id),
    isShopOpen: nextOpen,
  });

  revalidatePath("/seller/dashboard");
}

async function saveScheduleAction(formData) {
  "use server";
  const auth = await getAuth();
  if (!auth) return;
  await connectDB();

  const auto = formData.get("autoSchedule") === "on";
  const openT = formData.get("shopOpenTime") || "09:00";
  const closeT = formData.get("shopCloseTime") || "22:00";
  const now = new Date();
  const nowTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const inTime = checkInTime(openT, closeT, nowTime);

  const user = await User.findById(auth.userId || auth.id);
  if (user) {
    user.autoSchedule = auto;
    user.shopOpenTime = openT;
    user.shopCloseTime = closeT;
    if (auto && inTime) {
      user.isShopOpen = true;
      if (!user.shopLastOpenedAt) user.shopLastOpenedAt = now;
    }
    await user.save();
  }

  await pusherServer?.trigger("shops-channel", "shop-status-changed", {
    sellerId: String(auth.userId || auth.id),
    isShopOpen: auto ? inTime : (user?.isShopOpen ?? true),
  });

  revalidatePath("/seller/dashboard");
}
async function DashboardContent() {
  const auth = await getAuth();
  if (!auth) redirect("/login");
  const sellerId = auth.userId || auth.id;

  await connectDB();
  const sellerObjId = mongoose.Types.ObjectId.isValid(sellerId)
    ? new mongoose.Types.ObjectId(sellerId)
    : sellerId;

  const [sellerDoc, totalProducts, catStats, orders, settings] =
    await Promise.all([
      User.findById(sellerObjId)
        .select(
          "isShopOpen autoSchedule shopOpenTime shopCloseTime shopLastOpenedAt shopLogs",
        )
        .lean(),
      Product.countDocuments({ sellerId: sellerObjId }),
      Product.aggregate([
        { $match: { sellerId: sellerObjId } },
        {
          $group: {
            _id: { $ifNull: ["$category", "সাধারণ"] },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Order.find({ "items.sellerId": sellerObjId })
        .select("orderId customer_name status deliveryStatus items createdAt")
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Setting.collection.findOne(
        { key: "global_settings" },
        { projection: { commissionPercent: 1 } },
      ),
    ]);

  let totalRevenue = 0,
    pendingOrdersCount = 0;
  const recentOrders = orders.slice(0, 5).map((o) => {
    const items = (o.items || []).filter(
      (i) => i.sellerId?.toString() === sellerId.toString(),
    );
    return {
      _id: o._id.toString(),
      orderId: o.orderId || o._id.toString().slice(-6).toUpperCase(),
      customerName: o.customer_name || "ক্রেতা",
      status:
        o.deliveryStatus === "delivered" ? "delivered" : o.status || "pending",
      amount: items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0),
      itemCount: items.length,
      date: new Date(o.createdAt).toLocaleDateString("bn-BD", {
        day: "numeric",
        month: "short",
      }),
    };
  });

  orders.forEach((o) => {
    const items = (o.items || []).filter(
      (i) => i.sellerId?.toString() === sellerId.toString(),
    );
    const sub = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);
    if (o.deliveryStatus === "delivered" || o.status === "delivered")
      totalRevenue += sub;
    else if (o.status !== "cancelled") pendingOrdersCount++;
  });

  const commissionPercent = Number(settings?.commissionPercent ?? 5);
  const commissionAmount = Math.round((totalRevenue * commissionPercent) / 100);

  const now = new Date();
  const nowTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const inTime = checkInTime(
    sellerDoc?.shopOpenTime,
    sellerDoc?.shopCloseTime,
    nowTime,
  );
  const isOpen = sellerDoc?.autoSchedule
    ? inTime
    : (sellerDoc?.isShopOpen ?? true);

  let startTs = sellerDoc?.shopLastOpenedAt
    ? new Date(sellerDoc.shopLastOpenedAt).getTime()
    : null;
  if (
    !startTs &&
    isOpen &&
    sellerDoc?.autoSchedule &&
    sellerDoc?.shopOpenTime
  ) {
    const [oh, om] = sellerDoc.shopOpenTime.split(":").map(Number);
    const dhakaNow = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" }),
    );
    dhakaNow.setHours(oh, om, 0, 0);
    startTs = dhakaNow.getTime();
  }

  const logs = sellerDoc?.shopLogs || [];
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
  }).format(now);
  const bonus =
    isOpen && startTs
      ? Math.max(0, Math.round((now.getTime() - startTs) / 60000))
      : 0;
  const todayMins =
    (logs.find((l) => l.date === todayStr)?.durationMinutes || 0) + bonus;
  const monthMins =
    logs
      .filter((l) => l.date?.startsWith(todayStr.slice(0, 7)))
      .reduce((s, l) => s + (l.durationMinutes || 0), 0) + bonus;

  return (
    <div className="space-y-4 sm:space-y-5">
     

           <div className={`rounded-2xl border bg-white shadow-2xs overflow-hidden transition-colors ${isOpen ? "border-emerald-200/90" : "border-rose-200/90"}`}>
        {/* ১. টপ স্ট্যাটাস ও কুইক অ্যাকশন */}
        <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOpen ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
              <h2 className="font-bold text-slate-800 text-sm sm:text-base truncate">
                দোকান: <span className={isOpen ? "text-emerald-600" : "text-rose-600"}>{isOpen ? "খোলা (ON)" : "বন্ধ (OFF)"}</span>
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              আজ সক্রিয়: <strong className="text-slate-800 font-semibold">{fmtMins(todayMins)}</strong>
            </p>
          </div>

          <form action={toggleShopAction} className="shrink-0">
            <button
              type="submit"
              className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold text-white transition active:scale-95 cursor-pointer shadow-2xs whitespace-nowrap ${
                isOpen ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {isOpen ? "দোকান বন্ধ করুন" : "দোকান চালু করুন"}
            </button>
          </form>
        </div>

        {/* ২. অটো সময়সূচি ইনসেট বক্স */}
        <form action={saveScheduleAction} className="mx-3.5 sm:mx-4 mb-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/90 border border-slate-200/70 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3 text-xs">
          <label className="flex items-center justify-between sm:justify-start gap-2 font-bold text-slate-700 cursor-pointer select-none">
            <span className="flex items-center gap-1.5">
              <input type="checkbox" name="autoSchedule" defaultChecked={sellerDoc?.autoSchedule ?? false} className="w-4 h-4 accent-emerald-600 rounded cursor-pointer" />
              <span>অটো সময়সূচি</span>
            </span>
            <span className="sm:hidden text-[10px] font-medium text-slate-400">স্বয়ংক্রিয় ON/OFF</span>
          </label>

          <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2">
            <div className="flex items-center justify-between gap-1 bg-white border border-slate-200/90 rounded-lg px-2 py-1.5 shadow-2xs">
              <span className="text-[11px] text-slate-400 font-semibold shrink-0">খোলা</span>
              <input type="time" name="shopOpenTime" defaultValue={sellerDoc?.shopOpenTime || "09:00"} className="bg-transparent text-slate-800 font-bold text-[11px] sm:text-xs outline-none w-full min-w-0 text-right sm:text-left" />
            </div>

            <div className="flex items-center justify-between gap-1 bg-white border border-slate-200/90 rounded-lg px-2 py-1.5 shadow-2xs">
              <span className="text-[11px] text-slate-400 font-semibold shrink-0">বন্ধ</span>
              <input type="time" name="shopCloseTime" defaultValue={sellerDoc?.shopCloseTime || "22:00"} className="bg-transparent text-slate-800 font-bold text-[11px] sm:text-xs outline-none w-full min-w-0 text-right sm:text-left" />
            </div>

           <button
  type="submit"
  className="col-span-2 sm:col-span-1 w-full sm:w-auto px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-2xs transition active:scale-95 cursor-pointer whitespace-nowrap"
>
  সেভ করুন
</button>
          </div>
        </form>

        {/* ৩. স্লিম ফুটার বার */}
        {logs.length > 0 && (
          <div className="px-3.5 sm:px-4 py-2 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
            <span className="text-slate-500 whitespace-nowrap">রেকর্ড: <strong className="text-slate-700">{logs.length} দিন</strong></span>
            <Link href="/seller/shop-history" className="font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap">
              খোলা থাকার ইতিহাস →
            </Link>
          </div>
        )}
      </div>



      <SellerOverviewCards
        sellerName={auth.name || "সেলার"}
        netReceivable={totalRevenue - commissionAmount}
        totalRevenue={totalRevenue}
        commissionPercent={commissionPercent}
        commissionAmount={commissionAmount}
        pendingOrdersCount={pendingOrdersCount}
        totalProducts={totalProducts}
      />
      <SellerCategorySummary
        categories={catStats.map((c) => ({
          name: c._id || "সাধারণ",
          count: c.count || 0,
        }))}
      />
      <SellerRecentActivity recentOrders={recentOrders} />
    </div>
  );
}

export default function SellerDashboardPage() {
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
      <Suspense
        fallback={
          <div className="h-64 bg-emerald-50/70 rounded-2xl animate-pulse" />
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}
