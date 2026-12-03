import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import { checkServiceArea } from "@/lib/checkServiceArea";
import { getAutoDivision } from "@/utils/bdDivisionMap";


function extractNumber(val) {
  if (typeof val === "number") return val;
  if (!val) return 0;
  const cleaned = val.toString().replace(/[^0-9.]/g, "");
  return Number(cleaned) || 0;
}

async function getUserFromCookie() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return null;

    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch (error) {
    return null;
  }
}

// ১. কাস্টমারের অর্ডার লিস্ট ও প্রোফাইল তথ্য (রাইডার, সেলার ও ফিডব্যাকসহ)
export async function GET() {
  try {
    await connectDB();
    const user = await getUserFromCookie();
    const userId = user ? user.userId || user.id || user._id || user.sub : null;

    if (!userId) {
      return NextResponse.json({ success: true, orders: [], customer: null }, { status: 200 });
    }

    const customerDoc = await User.findById(userId)
      .select("name email phone role")
      .lean();

    const queryConditions = [
      { customerId: userId },
      { customer: userId },
      { userId: userId },
    ];

    if (customerDoc?.phone) {
      queryConditions.push({ customer_phone: customerDoc.phone });
    }

    const rawOrders = await Order.find({ $or: queryConditions })
      .populate("riderId", "name phone upazila")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const sellerIds = [
      ...new Set(
        rawOrders.flatMap((o) =>
          (o.items || [])
            .map((i) => i.sellerId?.toString())
            .filter((id) => mongoose.Types.ObjectId.isValid(id))
        )
      ),
    ];

    const sellers =
      sellerIds.length > 0
        ? await User.find({ _id: { $in: sellerIds } })
            .select("name shopName phone")
            .lean()
        : [];

    const sellerMap = new Map(sellers.map((s) => [s._id.toString(), s]));

    const formattedOrders = rawOrders.map((o) => {
      const shops = [...new Set((o.items || []).map((i) => i.shopName).filter(Boolean))];

      return {
        id: o.orderId || o._id.toString().slice(-6).toUpperCase(),
        date: new Date(o.createdAt).toLocaleDateString("bn-BD", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        total: `৳${Math.round(o.total_amount || 0)}`,
        status: o.deliveryStatus === "delivered" ? "delivered" : o.status || "pending",
        paymentMethod: o.payment_method || "Cash on Delivery",
        address: `${o.customer_address || ""}, ${o.upazila || ""}${o.district ? `, ${o.district}` : ""}`,
        customerAddress: `${o.customer_address || ""}, ${o.upazila || ""}${o.district ? `, ${o.district}` : ""}`,
        rider: o.riderId
          ? {
              name: o.riderId.name || "নির্ধারিত রাইডার",
              phone: o.riderId.phone || "নম্বর নেই",
              upazila: o.riderId.upazila || "",
            }
          : null,
        shops: shops.length > 0 ? shops : ["উপজেলা ভেরিফায়েড স্টোর"],
        feedback:
          o.feedback && (o.feedback.isSubmitted || o.feedback.sellerRating || o.feedback.riderRating)
            ? {
                isSubmitted: true,
                sellerRating: o.feedback.sellerRating,
                sellerComment: o.feedback.sellerComment || "",
                riderRating: o.feedback.riderRating,
                riderComment: o.feedback.riderComment || "",
              }
            : null,
        items: (o.items || []).map((i) => {
          const sellerInfo = sellerMap.get(i.sellerId?.toString()) || {};
          return {
            name: i.name || i.title || "পণ্য",
            qty: i.unitLabel || `${i.qty || 1} টি`,
            price: `৳${Math.round((i.price || 0) * (i.qty || 1))}`,
            shopName: i.shopName || sellerInfo.shopName || "উপজেলা ভেরিফায়েড স্টোর",
            sellerName: sellerInfo.name || "",
            sellerPhone: sellerInfo.phone || "",
          };
        }),
      };
    });

        const cookieStore = await cookies();
    const isSuperAdmin =
      Boolean(cookieStore.get("super_admin_token")?.value) ||
      ["super_admin", "admin"].includes(customerDoc?.role);

    return NextResponse.json(
      {
        success: true,
        isSuperAdmin,
        orders: formattedOrders,
        customer: customerDoc ? JSON.parse(JSON.stringify(customerDoc)) : null,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Fetch Orders Error:", error);
    return NextResponse.json(
      { success: false, orders: [], customer: null, error: "অর্ডার লোড হয়নি" },
      { status: 500 }
    );
  }
}
// ২. চেকআউট থেকে নতুন অর্ডার তৈরির POST API
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const {
      items = [],
      customer_name,
      customer_phone,
      district = "কিশোরগঞ্জ",
      upazila = "ভৈরব",
      customer_address,
      division = "",
       union = "",
      delivery_charge = 0,
      payment_method = "Cash on Delivery",
      useWallet = false,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "আপনার কার্ট খালি রয়েছে" }, { status: 400 });
    }

        // এরিয়া-ভিত্তিক সার্ভিস ON/OFF যাচাই (ওয়ালেট কর্তনের আগেই চেক করা)
    const resolvedDivision = division || (district ? getAutoDivision(district) : "");
    const areaCheck = await checkServiceArea({
      division: resolvedDivision,
      district,
      upazila,
      union,
    });

    if (!areaCheck.allowed) {
      return NextResponse.json({ error: areaCheck.message }, { status: 403 });
    }


    const user = await getUserFromCookie();
    const customerId = user ? user.userId || user.id || user._id || user.sub : null;

    const validProductIds = items
      .map((i) => i.productId || i._id || i.id)
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const dbProducts = await Product.find({ _id: { $in: validProductIds } })
      .select("title price sellerId shopName")
      .lean();

    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    let calculatedSubtotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const pid = (item.productId || item._id || item.id)?.toString();
      const dbProduct = productMap.get(pid);

      const finalPrice = dbProduct ? Number(dbProduct.price) : extractNumber(item.price);
      const finalQty = Number(item.qty || item.quantity || 1);
      calculatedSubtotal += finalPrice * finalQty;

      let validSellerId = dbProduct?.sellerId || item.sellerId;
      if (!mongoose.Types.ObjectId.isValid(validSellerId)) {
        validSellerId = new mongoose.Types.ObjectId();
      }

      verifiedItems.push({
        productId: mongoose.Types.ObjectId.isValid(pid) ? pid : new mongoose.Types.ObjectId(),
        name: dbProduct?.title || item.name || item.title || "পণ্য",
        qty: finalQty,
        price: finalPrice,
        sellerId: validSellerId,
        shopName: dbProduct?.shopName || item.shopName || "উপজেলা ভেরিফায়েড স্টোর",
        itemStatus: "pending",
      });
    }

    const safeDeliveryCharge = Math.max(0, Number(delivery_charge || 0));
    const grossBill = Math.round(calculatedSubtotal + safeDeliveryCharge);

    // ওয়ালেট ব্যালেন্স যাচাই ও কর্তন (সার্ভার-সাইড সুরক্ষা)
    let walletUsedAmount = 0;
    if (useWallet && customerId && mongoose.Types.ObjectId.isValid(customerId)) {
      const customerDoc = await User.findById(customerId).select("walletBalance").lean();
      const availableBalance = Number(customerDoc?.walletBalance || 0);

      if (availableBalance > 0) {
        walletUsedAmount = Math.min(availableBalance, grossBill);
        walletUsedAmount = Math.round(walletUsedAmount * 100) / 100;

        if (walletUsedAmount > 0) {
          await User.updateOne(
            { _id: customerId },
            {
              $inc: {
                walletBalance: -walletUsedAmount,
                totalCashbackUsed: walletUsedAmount,
              },
            }
          );
        }
      }
    }

    const finalPayableAmount = Math.max(0, Math.round(grossBill - walletUsedAmount));
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const generatedOrderId = `UB-${randomNum}`;

    const newOrder = await Order.create({
      orderId: generatedOrderId,
      customerId,
      customer_name: customer_name || "সম্মানিত ক্রেতা",
      customer_phone: customer_phone || "",
      district,
      upazila,
      customer_address: customer_address || "",
      delivery_charge: safeDeliveryCharge,
      discount: walletUsedAmount,
      total_amount: finalPayableAmount,
      payment_method:
        walletUsedAmount > 0 && finalPayableAmount === 0
          ? "Wallet Balance"
          : walletUsedAmount > 0
          ? `${payment_method} + Wallet (৳${walletUsedAmount})`
          : payment_method,
      paymentStatus: finalPayableAmount === 0 ? "Paid" : "Unpaid",
      items: verifiedItems,
    });

    const stockUpdates = verifiedItems.map((item) => ({
      updateOne: {
        filter: { _id: item.productId, stock: { $gt: 0 } },
        update: { $inc: { stock: -item.qty } },
      },
    }));

    if (stockUpdates.length > 0) {
      await Product.bulkWrite(stockUpdates);
    }

    return NextResponse.json(
      { success: true, message: "অর্ডার সফলভাবে সম্পন্ন হয়েছে!", order: newOrder },
      { status: 201 }
    );
  } catch (error) {
    console.error("Order Creation Error:", error);
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে: " + error.message },
      { status: 500 }
    );
  }
}
