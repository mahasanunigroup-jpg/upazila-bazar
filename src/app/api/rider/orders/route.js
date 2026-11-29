import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import connectDB from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";
import PlatformSetting from "@/models/PlatformSetting";
import ReferralSettings from "@/models/ReferralSettings";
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
    let creditedReferralBonus = 0;

    if (deliveryStatus === "delivered") {
      updateData.status = "delivered";
      updateData.paymentStatus = "Paid";

      // কাস্টমার, গ্লোবাল ক্যাশব্যাক সেটিং এবং রেফারেল সেটিং প্যারালালভাবে আনা
      if (order.customerId) {
        const [customer, setting, refSetting] = await Promise.all([
          User.findById(order.customerId).select("role accountType referredBy").lean(),
          PlatformSetting.findOne({ key: "global_settings" }).lean(),
          ReferralSettings.findOne().lean(),
        ]);

        // পণ্যের আসল মূল্য ও প্ল্যাটফর্ম কমিশন হিসাব (ক্যাশব্যাক ও রেফারেল উভয়ের জন্য)
        const itemsSubtotal =
          Array.isArray(order.items) && order.items.length > 0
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

        // ১. কাস্টমার নিজস্ব ক্যাশব্যাক হিসাব
        const isCashbackEnabled = setting?.isCashbackEnabled ?? true;
        const sharePercent = Number(setting?.customerCashbackSharePercent ?? 20);

        if (
          !order.isCashbackCredited &&
          customer &&
          customer.role === "customer" &&
          isCashbackEnabled &&
          sharePercent > 0
        ) {
          const rawCashback = (platformCommission * sharePercent) / 100;
          creditedCashback = Math.round(rawCashback * 100) / 100;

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

        // ২. কর্পোরেট রেফারেল অর্ডার কমিশন + মাইলস্টোন এক্সট্রা % বোনাস
        if (
          !order.isReferralCommissionCredited &&
          customer?.referredBy &&
          refSetting?.isReferralActive &&
          platformCommission > 0
        ) {
          const referrer = await User.findById(customer.referredBy)
            .select("achievedMilestones")
            .lean();

          if (referrer) {
            let totalRefPercent = Number(refSetting.orderCommissionPercent || 0);

            // রেফারার যদি কোনো মাইলস্টোন অর্জন করে থাকে, সর্বোচ্চ অর্জিত মাইলস্টোনের এক্সট্রা % যোগ হবে
            if (
              Array.isArray(referrer.achievedMilestones) &&
              referrer.achievedMilestones.length > 0 &&
              Array.isArray(refSetting.milestones)
            ) {
              const unlocked = refSetting.milestones.filter((m) =>
                referrer.achievedMilestones.includes(m.pairCount)
              );
              if (unlocked.length > 0) {
                const maxExtraPercent = Math.max(
                  ...unlocked.map((m) => Number(m.bonusAmountOrPercent || 0))
                );
                totalRefPercent += maxExtraPercent;
              }
            }

            if (totalRefPercent > 0) {
              creditedReferralBonus =
                Math.round(((platformCommission * totalRefPercent) / 100) * 100) / 100;

              if (creditedReferralBonus > 0) {
                updateData.referralCommissionAmount = creditedReferralBonus;
                updateData.isReferralCommissionCredited = true;

                await User.updateOne(
                  { _id: customer.referredBy },
                  {
                    $inc: {
                      walletBalance: creditedReferralBonus,
                      totalReferralEarned: creditedReferralBonus,
                    },
                  }
                );
              }
            }
          }
        }
      }
    }

    await Order.updateOne(
      { _id: orderId, riderId: riderId },
      { $set: updateData }
    );

    // অডিট লগে রাইডারের স্ট্যাটাস ও বোনাস রেকর্ড সেভ করা
    await recordAuditLog({
      admin: rider,
      actionType: "ORDER_STATUS",
      targetId: order.orderId || orderId,
      description: `রাইডার (${rider.name || "Rider"}) অর্ডার #${order.orderId || orderId}-এর ডেলিভারি স্ট্যাটাস '${deliveryStatus}' করেছেন।${
        creditedCashback > 0 ? ` (কাস্টমার ক্যাশব্যাক: +৳${creditedCashback})` : ""
      }${
        creditedReferralBonus > 0 ? ` (রেফারেল কমিশন: +৳${creditedReferralBonus})` : ""
      }`,
      metadata: {
        oldStatus: order.deliveryStatus,
        newStatus: deliveryStatus,
        creditedCashback,
        creditedReferralBonus,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "ডেলিভারি স্ট্যাটাস আপডেট হয়েছে",
        cashbackAmount: creditedCashback,
        referralCommissionAmount: creditedReferralBonus,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Rider Update Error:", error);
    return NextResponse.json({ error: "আপডেট করতে সমস্যা হয়েছে" }, { status: 500 });
  }
}
