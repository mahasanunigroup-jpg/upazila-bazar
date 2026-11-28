import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import connectDB from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";
import PlatformSetting from "@/models/PlatformSetting";
import { recordAuditLog } from "@/lib/auditLogger";

async function verifyRider() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return null;

    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    if (payload.role !== "rider" && payload.role !== "admin") return null;
    return payload;
  } catch (error) {
    return null;
  }
}

export async function PATCH(req) {
  try {
    const rider = await verifyRider();
    if (!rider) {
      return NextResponse.json({ error: "অনুমোদিত রাইডার নন" }, { status: 401 });
    }

    const { orderId, deliveryStatus } = await req.json();
    const riderId = (rider.userId || rider.id)?.toString();

    await connectDB();

    const order = await Order.findOne({ _id: orderId, riderId: riderId }).lean();
    if (!order) {
      return NextResponse.json({ error: "অর্ডারটি পাওয়া যায়নি" }, { status: 404 });
    }

    const updateData = { deliveryStatus };
    let creditedCashback = 0;

    if (deliveryStatus === "delivered") {
      updateData.status = "delivered";
      updateData.paymentStatus = "Paid";

      // রেজিস্টার্ড (কর্পোরেট) কাস্টমার হলে এবং আগে ক্যাশব্যাক না পেয়ে থাকলে অটো-ক্যাশব্যাক হিসাব
      if (order.customerId && !order.isCashbackCredited) {
        const [customer, setting] = await Promise.all([
          User.findById(order.customerId).select("role accountType").lean(),
          PlatformSetting.findOne({ key: "global_settings" }).lean(),
        ]);

        const isCashbackEnabled = setting?.isCashbackEnabled ?? true;
        const sharePercent = Number(setting?.customerCashbackSharePercent ?? 20);

        if (
          customer &&
          customer.role === "customer" &&
          isCashbackEnabled &&
          sharePercent > 0
        ) {
          // পণ্যের আসল মূল্য (ডেলিভারি চার্জ বাদে) থেকে প্ল্যাটফর্ম কমিশন ও কাস্টমার শেয়ার বের করা
          const itemsSubtotal = Array.isArray(order.items) && order.items.length > 0
            ? order.items.reduce(
                (sum, item) =>
                  item.itemStatus !== "cancelled"
                    ? sum + Number(item.price || 0) * Number(item.qty || 1)
                    : sum,
                0
              )
            : Math.max(0, Number(order.total_amount || 0) - Number(order.delivery_charge || 0));

          const platformCommissionRate = Number(order.commissionRate ?? 5);
          const platformCommission = (itemsSubtotal * platformCommissionRate) / 100;
          const rawCashback = (platformCommission * sharePercent) / 100;
          creditedCashback = Math.round(rawCashback * 100) / 100; // ২ দশমিক স্থান পর্যন্ত

          if (creditedCashback > 0) {
            updateData.cashbackAmount = creditedCashback;
            updateData.isCashbackCredited = true;

            await User.updateOne(
              { _id: order.customerId },
              {
                $inc: {
                  walletBalance: creditedCashback,
                  totalCashbackEarned: creditedCashback,
                },
              }
            );
          }
        }
      }
    }

    await Order.updateOne(
      { _id: orderId, riderId: riderId },
      { $set: updateData }
    );

    // অডিট লগে রাইডারের স্ট্যাটাস পরিবর্তনের রেকর্ড সেভ করা
    await recordAuditLog({
      admin: rider,
      actionType: "ORDER_STATUS",
      targetId: order.orderId || orderId,
      description: `রাইডার (${rider.name || "Rider"}) অর্ডার #${order.orderId || orderId}-এর ডেলিভারি স্ট্যাটাস '${deliveryStatus}' করেছেন।${
        creditedCashback > 0 ? ` (কাস্টমার ক্যাশব্যাক: +৳${creditedCashback})` : ""
      }`,
      metadata: {
        oldStatus: order.deliveryStatus,
        newStatus: deliveryStatus,
        creditedCashback,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "ডেলিভারি স্ট্যাটাস আপডেট হয়েছে",
        cashbackAmount: creditedCashback,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Rider Update Error:", error);
    return NextResponse.json({ error: "আপডেট করতে সমস্যা হয়েছে" }, { status: 500 });
  }
}
