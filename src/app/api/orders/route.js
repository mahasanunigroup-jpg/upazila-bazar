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

const num = (v) =>
  typeof v === "number"
    ? v
    : Number(String(v || 0).replace(/[^0-9.]/g, "")) || 0;

async function getUser() {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET),
    );
    return payload;
  } catch {
    return null;
  }
}

// ১. কাস্টমারের অর্ডার লিস্ট ও প্রোফাইল তথ্য
export async function GET() {
  try {
    await connectDB();
    const user = await getUser();
    const userId = user?.userId || user?.id || user?._id || user?.sub;
    if (!userId)
      return NextResponse.json({ success: true, orders: [], customer: null });

    const customerDoc = await User.findById(userId)
      .select("name email phone role")
      .lean();
    const query = [{ customerId: userId }, { customer: userId }, { userId }];
    if (customerDoc?.phone) query.push({ customer_phone: customerDoc.phone });

    const rawOrders = await Order.find({ $or: query })
      .populate("riderId", "name phone upazila")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    const sellerIds = [
      ...new Set(
        rawOrders.flatMap((o) =>
          (o.items || [])
            .map((i) => i.sellerId?.toString())
            .filter((id) => mongoose.Types.ObjectId.isValid(id)),
        ),
      ),
    ];
    const sellers = sellerIds.length
      ? await User.find({ _id: { $in: sellerIds } })
          .select("name shopName phone")
          .lean()
      : [];
    const sellerMap = new Map(sellers.map((s) => [s._id.toString(), s]));

    const orders = rawOrders.map((o) => {
      const shops = [
        ...new Set((o.items || []).map((i) => i.shopName).filter(Boolean)),
      ];
      const addr = `${o.customer_address || ""}, ${o.upazila || ""}${o.district ? `, ${o.district}` : ""}`;
      return {
        id: o.orderId || o._id.toString().slice(-6).toUpperCase(),
        date: new Date(o.createdAt).toLocaleDateString("bn-BD", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        total: `৳${Math.round(o.total_amount || 0)}`,
        status:
          o.deliveryStatus === "delivered"
            ? "delivered"
            : o.status || "pending",
        paymentMethod: o.payment_method || "Cash on Delivery",
        address: addr,
        customerAddress: addr,
        rider: o.riderId
          ? {
              name: o.riderId.name || "নির্ধারিত রাইডার",
              phone: o.riderId.phone || "নম্বর নেই",
              upazila: o.riderId.upazila || "",
            }
          : null,
        shops: shops.length ? shops : ["উপজেলা ভেরিফায়েড স্টোর"],
        feedback:
          o.feedback &&
          (o.feedback.isSubmitted ||
            o.feedback.sellerRating ||
            o.feedback.riderRating)
            ? {
                isSubmitted: true,
                sellerRating: o.feedback.sellerRating,
                sellerComment: o.feedback.sellerComment || "",
                riderRating: o.feedback.riderRating,
                riderComment: o.feedback.riderComment || "",
              }
            : null,
        items: (o.items || []).map((i) => {
          const s = sellerMap.get(i.sellerId?.toString()) || {};
          return {
            name: i.name || i.title || "পণ্য",
            qty: i.unitLabel || `${i.qty || 1} টি`,
            price: `৳${Math.round((i.price || 0) * (i.qty || 1))}`,
            shopName: i.shopName || s.shopName || "উপজেলা ভেরিফায়েড স্টোর",
            sellerName: s.name || "",
            sellerPhone: s.phone || "",
          };
        }),
      };
    });

    const isSuperAdmin =
      Boolean((await cookies()).get("super_admin_token")?.value) ||
      ["super_admin", "admin"].includes(customerDoc?.role);
    return NextResponse.json({
      success: true,
      isSuperAdmin,
      orders,
      customer: customerDoc ? JSON.parse(JSON.stringify(customerDoc)) : null,
    });
  } catch (error) {
    console.error("Fetch Orders Error:", error);
    return NextResponse.json(
      { success: false, orders: [], customer: null, error: "অর্ডার লোড হয়নি" },
      { status: 500 },
    );
  }
}

// ২. চেকআউট থেকে নতুন অর্ডার তৈরি (বন্ধ দোকান ব্লকিং ও ওয়ালেট সুরক্ষাসহ)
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

    if (!items.length)
      return NextResponse.json(
        { error: "আপনার কার্ট খালি রয়েছে" },
        { status: 400 },
      );

    const areaCheck = await checkServiceArea({
      division: division || (district ? getAutoDivision(district) : ""),
      district,
      upazila,
      union,
    });
    if (!areaCheck.allowed)
      return NextResponse.json({ error: areaCheck.message }, { status: 403 });

    const user = await getUser();
    const customerId = user?.userId || user?.id || user?._id || user?.sub;
    const validIds = items
      .map((i) => i.productId || i._id || i.id)
      .filter((id) => mongoose.Types.ObjectId.isValid(id));
    const dbProducts = await Product.find({ _id: { $in: validIds } })
      .select("title price sellerId shopName")
      .lean();
    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    // সেলারের দোকান খোলা আছে কি না যাচাই (বন্ধ থাকলে অর্ডার ব্লক)
    const sellerIds = [
      ...new Set(
        dbProducts
          .map((p) => p.sellerId?.toString())
          .filter((id) => mongoose.Types.ObjectId.isValid(id)),
      ),
    ];
    if (sellerIds.length) {
      const sellers = await User.find({ _id: { $in: sellerIds } })
        .select("shopName isShopOpen autoSchedule shopOpenTime shopCloseTime")
        .lean();
      const nowTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
      const closed = sellers.find((s) => {
        const inTime =
          s.shopOpenTime &&
          s.shopCloseTime &&
          (s.shopOpenTime <= s.shopCloseTime
            ? nowTime >= s.shopOpenTime && nowTime <= s.shopCloseTime
            : nowTime >= s.shopOpenTime || nowTime <= s.shopCloseTime);
        return s.autoSchedule ? !inTime : s.isShopOpen === false;
      });
    }

    let subtotal = 0;
    const verifiedItems = items.map((item) => {
      const pid = (item.productId || item._id || item.id)?.toString();
      const dbP = productMap.get(pid);
      const price = dbP ? Number(dbP.price) : num(item.price);
      const qty = Number(item.qty || item.quantity || 1);
      subtotal += price * qty;
      return {
        productId: mongoose.Types.ObjectId.isValid(pid)
          ? pid
          : new mongoose.Types.ObjectId(),
        name: dbP?.title || item.name || item.title || "পণ্য",
        qty,
        price,
        sellerId: mongoose.Types.ObjectId.isValid(
          dbP?.sellerId || item.sellerId,
        )
          ? dbP?.sellerId || item.sellerId
          : new mongoose.Types.ObjectId(),
        shopName: dbP?.shopName || item.shopName || "উপজেলা ভেরিফায়েড স্টোর",
        itemStatus: "pending",
      };
    });

    const grossBill = Math.round(
      subtotal + Math.max(0, Number(delivery_charge || 0)),
    );
    let walletUsedAmount = 0;

    if (
      useWallet &&
      customerId &&
      mongoose.Types.ObjectId.isValid(customerId)
    ) {
      const cDoc = await User.findById(customerId)
        .select("walletBalance")
        .lean();
      const avail = Number(cDoc?.walletBalance || 0);
      if (avail > 0) {
        walletUsedAmount = Math.round(Math.min(avail, grossBill));
        await User.findByIdAndUpdate(customerId, {
          $inc: {
            walletBalance: -walletUsedAmount,
            totalCashbackUsed: walletUsedAmount,
          },
        });
      }
    }

    const order = await Order.create({
      orderId: `UB-${Date.now().toString().slice(-6)}`,
      customerId: mongoose.Types.ObjectId.isValid(customerId)
        ? customerId
        : null,
      customer_name,
      customer_phone,
      division: division || (district ? getAutoDivision(district) : ""),
      district,
      upazila,
      union,
      customer_address,
      items: verifiedItems,
      delivery_charge: Math.max(0, Number(delivery_charge || 0)),
      walletUsedAmount,
      total_amount: Math.max(0, grossBill - walletUsedAmount),
      payment_method,
      status: "pending",
    });

    return NextResponse.json(
      { success: true, message: "অর্ডার সফলভাবে সম্পন্ন হয়েছে!", order },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Order Error:", error);
    return NextResponse.json(
      { error: "অর্ডার তৈরি ব্যর্থ হয়েছে: " + error.message },
      { status: 500 },
    );
  }
}
