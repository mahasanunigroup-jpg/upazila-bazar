import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";
import PlatformSetting from "@/models/PlatformSetting";
import CommissionLog from "@/models/CommissionLog";

import CustomerTopBar from "@/components/customer/CustomerTopBar";
import CustomerWalletHub from "@/components/customer/CustomerWalletHub";

async function getAuthenticatedCustomer() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    if (payload.role !== "customer") return null;
    return payload;
  } catch {
    return null;
  }
}

async function WalletContent() {
  const auth = await getAuthenticatedCustomer();
  if (!auth) {
    redirect("/login?redirect=/customer/wallet");
  }

  await connectDB();
  const userId = auth.userId || auth.id || auth._id || auth.sub;

  const [userDoc, ordersDoc, settingsDoc, logsDoc] = await Promise.all([
    User.findById(userId).select("-password").lean(),
    Order.find({ customerId: userId })
      .select("orderId status deliveryStatus total_amount cashbackAmount createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    PlatformSetting.findOne({ key: "global_settings" }).lean(),
    CommissionLog.find({ userId })
      .populate("orderId", "orderId")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  if (!userDoc) redirect("/login");

  const customer = JSON.parse(JSON.stringify(userDoc));
  const orders = JSON.parse(JSON.stringify(ordersDoc)).map((o) => ({
    ...o,
    status: o.deliveryStatus === "delivered" ? "delivered" : (o.status || "pending").toLowerCase(),
    totalAmount: Number(o.total_amount ?? 0),
    cashbackAmount: Number(o.cashbackAmount || 0),
  }));
  const commissionLogs = JSON.parse(JSON.stringify(logsDoc || []));

  const cashbackPercent = settingsDoc?.customerCashbackSharePercent ?? 20;

  return (
    <>
      <CustomerTopBar customer={customer} />
      <CustomerWalletHub
        customer={customer}
        orders={orders}
        cashbackPercent={cashbackPercent}
        commissionLogs={commissionLogs}
      />
    </>
  );
}

export default function CustomerWalletPage() {
  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 pt-6 space-y-4 animate-pulse">
            <div className="h-44 bg-white rounded-xl border border-gray-200" />
            <div className="h-64 bg-white rounded-xl border border-gray-200" />
          </div>
        }
      >
        <WalletContent />
      </Suspense>
    </main>
  );
}
