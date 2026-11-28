import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";

import CustomerTopBar from "@/components/customer/CustomerTopBar";
import CustomerStats from "@/components/customer/CustomerStats";
import ProfileInfoForm from "@/components/customer/ProfileInfoForm";
import AddressBook from "@/components/customer/AddressBook";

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

function DashboardSkeleton() {
  return (
    <div>
      <div className="h-14 sm:h-16 bg-white border-b border-gray-200 animate-pulse" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6 pt-6 animate-pulse">
        <div className="h-20 bg-white rounded-xl border border-gray-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="h-24 bg-white rounded-xl border border-gray-200" />
          <div className="h-24 bg-white rounded-xl border border-gray-200" />
          <div className="h-24 bg-white rounded-xl border border-gray-200" />
          <div className="h-24 bg-white rounded-xl border border-gray-200" />
        </div>
        <div className="h-64 bg-white rounded-xl border border-gray-200" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const auth = await getAuthenticatedCustomer();

  if (!auth) {
    redirect("/login?redirect=/customer/dashboard");
  }

  await connectDB();

  const userId = auth.userId || auth.id || auth._id || auth.sub;

  const [userDoc, ordersDoc] = await Promise.all([
    User.findById(userId).select("-password").lean(),
    Order.find({ customerId: userId })
      .select("status deliveryStatus total_amount createdAt")
      .lean(),
  ]);

  if (!userDoc) {
    redirect("/login");
  }

  const customer = JSON.parse(JSON.stringify(userDoc));
  const rawOrders = JSON.parse(JSON.stringify(ordersDoc));

  const orders = rawOrders.map((o) => {
    const normalizedStatus =
      o.deliveryStatus === "delivered"
        ? "delivered"
        : (o.status || "pending").toLowerCase();

    const billAmount = Number(o.total_amount ?? 0);

    return {
      ...o,
      status: normalizedStatus,
      totalAmount: billAmount,
      total_amount: billAmount,
    };
  });

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let monthlyExpense = 0;
  let pendingOrders = 0;
  let deliveredOrders = 0;

  for (const o of orders) {
    if (o.status === "delivered") {
      deliveredOrders += 1;
    } else if (
      ["pending", "confirmed", "accepted", "processing", "shipped", "out_for_delivery"].includes(o.status)
    ) {
      pendingOrders += 1;
    }

    if (o.status !== "cancelled" && o.createdAt) {
      const orderDate = new Date(o.createdAt);
      if (
        orderDate.getMonth() === currentMonth &&
        orderDate.getFullYear() === currentYear
      ) {
        monthlyExpense += o.totalAmount;
      }
    }
  }

  const stats = {
    totalOrders: orders.length,
    pendingOrders,
    deliveredOrders,
    monthlyExpense,
  };

  return (
    <>
      <CustomerTopBar customer={customer} />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6 pt-6">
        <div className="bg-white px-4 py-3.5 sm:p-5 rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-base sm:text-xl font-bold text-gray-900">
              স্বাগতম, {customer.name}!
            </h1>
            <span className="text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              রেজিস্টার্ড কর্পোরেট অ্যাকাউন্ট
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-relaxed">
            আপনার অর্ডার, কর্পোরেট প্রোফাইল এবং ডেলিভারি ঠিকানা এখান থেকে পরিচালনা করুন।
          </p>
        </div>

        <CustomerStats stats={stats} orders={orders} />

        <div className="space-y-6">
          <ProfileInfoForm />
          <AddressBook initialAddresses={customer.addresses || []} />
        </div>
      </div>
    </>
  );
}

export default function CustomerDashboardPage() {
  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}
