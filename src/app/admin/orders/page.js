import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import connectDB from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";
import AdminRiderAssign from "@/components/AdminRiderAssign";
import UniversalPrintButtons from "@/components/invoice/UniversalPrintButtons";
import { verifyAdmin } from "@/lib/adminAuth";
import { buildLocationScope } from "@/lib/adminScope";

const STATUS_BN = {
  delivered: { label: "ডেলিভারড", cls: "bg-emerald-100 text-emerald-800" },
  assigned: { label: "রাইডার নির্ধারিত", cls: "bg-blue-100 text-blue-800" },
  picked: { label: "পথে আছে", cls: "bg-purple-100 text-purple-800" },
  cancelled: { label: "বাতিল", cls: "bg-rose-100 text-rose-800" },
  unassigned: { label: "অনির্ধারিত", cls: "bg-amber-100 text-amber-800" },
};

async function getAdminData(page = 1, limit = 15) {
  const admin = await verifyAdmin();
  if (!admin) redirect("/unauthorized");

  try {
    await connectDB();
    const locationFilter = buildLocationScope(admin);
    const skip = (page - 1) * limit;

    const [totalOrders, rawOrders, rawRiders] = await Promise.all([
      Order.countDocuments(locationFilter),
      Order.find(locationFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.find({ role: "rider", ...locationFilter })
        .select("name phone upazila district")
        .lean(),
    ]);

    const orders = rawOrders.map((o) => ({
      ...o,
      _id: o._id.toString(),
      customerId: o.customerId ? o.customerId.toString() : null,
      orderId: o.orderId || o._id.toString().slice(-6).toUpperCase(),
      customer_name: o.customer_name || o.customerName || "ক্রেতা",
      customer_phone: o.customer_phone || o.customerPhone || "",
      total_amount: o.total_amount || o.totalAmount || 0,
      riderId: o.riderId ? o.riderId.toString() : "",
      createdAt: o.createdAt ? o.createdAt.toISOString() : null,
      updatedAt: o.updatedAt ? o.updatedAt.toISOString() : null,
      items: (o.items || []).map((i, idx) => ({
        ...i,
        _id: i._id ? i._id.toString() : `item_${idx}`,
        productId: i.productId ? i.productId.toString() : null,
        sellerId: i.sellerId ? i.sellerId.toString() : null,
        name: i.name || i.title || "পণ্য",
        qty: i.qty || i.quantity || 1,
        price: Number(i.price || 0),
        shopName: i.shopName || "উপজেলা ভেরিফায়েড স্টোর",
      })),
    }));

    const riders = rawRiders.map((r) => ({ ...r, _id: r._id.toString() }));
    return { orders, riders, totalOrders };
  } catch (error) {
    console.error("Admin Orders Error:", error);
    return { orders: [], riders: [], totalOrders: 0 };
  }
}
async function AdminOrdersContent({ searchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp?.page) || 1);
  const limit = [15, 30, 50].includes(Number(sp?.limit))
    ? Number(sp.limit)
    : 15;

  const { orders, riders, totalOrders } = await getAdminData(page, limit);
  const totalPages = Math.max(1, Math.ceil(totalOrders / limit));

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-gray-800">
            অ্যাডমিন অর্ডার ও রাইডার ম্যানেজমেন্ট
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            অর্ডারের ওপর ক্লিক করে রাইডার অ্যাসাইন ও ইনভয়েস প্রিন্ট করুন
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs sm:text-sm font-semibold">
          <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg border border-blue-200">
            মোট অর্ডার: {totalOrders.toLocaleString("bn-BD")}
          </span>
          <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg border border-emerald-200">
            সক্রিয় রাইডার: {riders.length.toLocaleString("bn-BD")}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100 overflow-hidden">
        {orders.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">
            কোনো অর্ডার পাওয়া যায়নি
          </p>
        )}

        {orders.map((order) => {
          const st = STATUS_BN[order.deliveryStatus] || STATUS_BN.unassigned;
          return (
            <details key={order._id} className="group">
              <summary className="list-none cursor-pointer p-3.5 sm:px-5 flex items-center justify-between gap-2 hover:bg-gray-50 select-none [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-emerald-700 text-sm sm:text-base">
                      #{order.orderId}
                    </span>
                    <span className="font-semibold text-gray-800 text-xs sm:text-sm truncate">
                      {order.customer_name}
                    </span>
                    <span className="text-[11px] text-gray-400 hidden sm:inline">
                      • {order.items.length} টি পণ্য
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                    <span>
                      {order.upazila}
                      {order.district ? `, ${order.district}` : ""}
                    </span>
                    {order.customer_phone && (
                      <span className="font-medium text-gray-700">
                        • {order.customer_phone}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
                  <span
                    className={`text-[10px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full ${st.cls}`}
                  >
                    {st.label}
                  </span>
                  <span className="font-bold text-gray-900 text-sm sm:text-base">
                    ৳{order.total_amount}
                  </span>
                  <span className="text-gray-400 text-[10px] transition-transform group-open:rotate-180">
                    ▼
                  </span>
                </div>
              </summary>
              <div className="px-3.5 pb-4 pt-2.5 sm:px-5 bg-gray-50/80 border-t border-gray-100 space-y-3">
                {order.customer_address && (
                  <p className="text-xs text-gray-600">
                    <span className="font-semibold">ঠিকানা:</span>{" "}
                    {order.customer_address}
                  </p>
                )}

                <div className="bg-white p-2.5 rounded-lg border border-gray-200/80 divide-y divide-gray-100">
                  {order.items.map((item) => (
                    <div
                      key={item._id}
                      className="py-1.5 first:pt-0 last:pb-0 flex justify-between items-center text-xs"
                    >
                      <span className="text-gray-700 font-medium">
                        {item.name} (x{item.qty})
                      </span>
                      <div className="flex items-center gap-2">
                        {item.itemStatus && item.itemStatus !== "pending" && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                            {item.itemStatus}
                          </span>
                        )}
                        <span className="font-semibold text-gray-800">
                          ৳{item.price * item.qty}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  <AdminRiderAssign
                    orderId={order._id}
                    currentRiderId={order.riderId}
                    riders={riders}
                  />
                  <div className="flex justify-end">
                    <UniversalPrintButtons order={order} role="admin" />
                  </div>
                </div>
              </div>
            </details>
          );
        })}
      </div>

      {totalOrders > 0 && (
        <div className="mt-4 bg-white px-4 py-3 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 text-gray-600">
            <span>প্রতি পেজে:</span>
            {[15, 30, 50].map((sz) => (
              <Link
                key={sz}
                href={`?page=1&limit=${sz}`}
                className={`px-2 py-1 rounded border font-semibold ${
                  limit === sz
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                }`}
              >
                {sz.toLocaleString("bn-BD")}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Link
                href={`?page=${page - 1}&limit=${limit}`}
                className="px-3 py-1.5 rounded-lg border bg-gray-50 hover:bg-gray-100 font-semibold"
              >
                ← পূর্ববর্তী
              </Link>
            ) : (
              <span className="px-3 py-1.5 rounded-lg border text-gray-300 cursor-not-allowed">
                ← পূর্ববর্তী
              </span>
            )}

            <span className="font-semibold text-gray-700">
              পেজ {page.toLocaleString("bn-BD")} /{" "}
              {totalPages.toLocaleString("bn-BD")}
            </span>

            {page < totalPages ? (
              <Link
                href={`?page=${page + 1}&limit=${limit}`}
                className="px-3 py-1.5 rounded-lg border bg-emerald-600 text-white hover:bg-emerald-700 font-semibold"
              >
                পরবর্তী →
              </Link>
            ) : (
              <span className="px-3 py-1.5 rounded-lg border text-gray-300 cursor-not-allowed">
                পরবর্তী →
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminOrdersPage({ searchParams }) {
  return (
    <div className="p-3.5 sm:p-6 max-w-6xl mx-auto">
      <Suspense
        fallback={<div className="h-64 bg-gray-100 rounded-xl animate-pulse" />}
      >
        <AdminOrdersContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
