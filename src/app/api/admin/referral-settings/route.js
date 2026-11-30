import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import ReferralSettings from "@/models/ReferralSettings";
import User from "@/models/User";
import Order from "@/models/Order";

const ADMIN_ROLES = ["super_admin", "admin", "division_admin", "district_admin", "upazila_admin", "union_admin"];

async function getAuthenticatedAdmin() {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET));
    if (!ADMIN_ROLES.includes(payload.role)) return null;
    return await User.findById(payload.userId || payload.id).select("name role division district upazila union").lean();
  } catch {
    return null;
  }
}

function buildAreaFilter(admin) {
  if (!admin) return { _id: null };
  if (admin.role === "super_admin" || admin.role === "admin") return {};
  const filter = {};
  if (admin.division) filter.division = admin.division;
  if (["district_admin", "upazila_admin", "union_admin"].includes(admin.role) && admin.district) filter.district = admin.district;
  if (["upazila_admin", "union_admin"].includes(admin.role) && admin.upazila) filter.upazila = admin.upazila;
  if (admin.role === "union_admin" && admin.union) filter.union = admin.union;
  return Object.keys(filter).length > 0 ? filter : { _id: null };
}

async function fetchUserBinaryTree(targetUserId, areaFilter) {
  const rootUser = await User.findOne({ _id: targetUserId, ...areaFilter })
    .select("name phone referralCode division district upazila union rightChild leftChild rightCount leftCount biodata.avatar")
    .lean();
  if (!rootUser) return null;

  const selectFields = "name phone referralCode rightChild rightCount leftCount createdAt biodata.avatar";
  const allRelated = await User.find({
    $or: [{ referredBy: rootUser._id }, { _id: { $in: [rootUser.rightChild, rootUser.leftChild].filter(Boolean) } }],
  }).select(selectFields).lean();

  const userMap = new Map(allRelated.map((u) => [u._id.toString(), u]));

  const traverse = async (startId, sideLabel) => {
    const list = [];
    let currentId = startId?.toString() || null;
    let safety = 0;
    while (currentId && safety < 100) {
      const member = userMap.get(currentId) || (await User.findById(currentId).select(selectFields).lean());
      if (!member) break;
      list.push({
        id: member._id.toString(),
        name: member.name,
        phone: member.phone || "",
        avatar: member.biodata?.avatar || "",
        referralCode: member.referralCode || "",
        side: sideLabel,
        serialNo: safety + 1,
        rightCount: Number(member.rightCount || 0),
        leftCount: Number(member.leftCount || 0),
        joinedAt: member.createdAt ? new Date(member.createdAt).toISOString() : null,
        commissionEarned: 0,
        deliveredOrders: 0,
      });
      currentId = member.rightChild?.toString() || null;
      safety++;
    }
    return list;
  };

  const [rightChain, leftChain] = await Promise.all([
    traverse(rootUser.rightChild, "ডান (Right)"),
    traverse(rootUser.leftChild, "বাম (Left)"),
  ]);

  const allIds = [...rightChain, ...leftChain].map((m) => m.id);
  if (allIds.length > 0) {
    const objectIds = allIds.filter((id) => mongoose.Types.ObjectId.isValid(id)).map((id) => new mongoose.Types.ObjectId(id));
    const stats = await Order.aggregate([
      { $match: { customerId: { $in: [...objectIds, ...allIds] }, $or: [{ isReferralCommissionCredited: true }, { referralCommissionAmount: { $gt: 0 } }] } },
      { $group: { _id: { $toString: "$customerId" }, totalCommission: { $sum: { $ifNull: ["$referralCommissionAmount", 0] } }, orderCount: { $sum: 1 } } },
    ]);
    const statsMap = new Map(stats.map((s) => [s._id, { totalCommission: Math.round(s.totalCommission * 100) / 100, orderCount: s.orderCount }]));
    for (const m of [...rightChain, ...leftChain]) {
      if (statsMap.has(m.id)) {
        m.commissionEarned = statsMap.get(m.id).totalCommission;
        m.deliveredOrders = statsMap.get(m.id).orderCount;
      }
    }
  }

  return {
    root: {
      id: rootUser._id.toString(),
      name: rootUser.name,
      referralCode: rootUser.referralCode || "",
      avatar: rootUser.biodata?.avatar || "",
      area: [rootUser.union, rootUser.upazila, rootUser.district, rootUser.division].filter(Boolean).join(", "),
    },
    rightChain,
    leftChain,
  };
}

export async function GET(req) {
  try {
    await connectDB();
    const admin = await getAuthenticatedAdmin();
    if (!admin) return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস" }, { status: 401 });

    const areaFilter = buildAreaFilter(admin);
    const inspectUserId = new URL(req.url).searchParams.get("userId");

    if (inspectUserId) {
      const tree = await fetchUserBinaryTree(inspectUserId, areaFilter);
      if (!tree) return NextResponse.json({ error: "সদস্য পাওয়া যায়নি বা এলাকার বাইরে" }, { status: 404 });
      return NextResponse.json({ tree }, { headers: { "Cache-Control": "no-store" } });
    }

    const [settings, topReferrers] = await Promise.all([
      ReferralSettings.findOne().sort({ updatedAt: -1 }).lean(),
      User.find({
        role: "customer",
        ...areaFilter,
        $or: [{ rightCount: { $gt: 0 } }, { leftCount: { $gt: 0 } }, { referralCode: { $exists: true, $ne: "" } }],
      })
        .select("name phone referralCode division district upazila union rightCount leftCount totalReferralEarned walletBalance achievedMilestones isReferralFrozen")
        .sort({ rightCount: -1, leftCount: -1, createdAt: -1 })
        .limit(500)
        .lean(),
    ]);

    const isSuper = admin.role === "super_admin" || admin.role === "admin";
    return NextResponse.json(
      {
        adminInfo: {
          role: admin.role,
          isSuperAdmin: isSuper,
          areaLabel: isSuper ? "সারা বাংলাদেশ (সব এলাকা)" : [admin.union, admin.upazila, admin.district, admin.division].filter(Boolean).join(", "),
        },
        settings: settings || { isReferralActive: true, orderCommissionPercent: 2, milestones: [] },
        topReferrers,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message || "ডাটা লোড এরর" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const admin = await getAuthenticatedAdmin();
    if (!admin || (admin.role !== "super_admin" && admin.role !== "admin")) {
      return NextResponse.json({ error: "শুধুমাত্র সুপার অ্যাডমিন পরিবর্তন করতে পারবেন!" }, { status: 403 });
    }
    const body = await req.json();
    const updated = await ReferralSettings.findOneAndUpdate(
      {},
      {
        $set: {
          isReferralActive: Boolean(body.isReferralActive),
          orderCommissionPercent: Number(body.orderCommissionPercent) || 0,
          milestones: Array.isArray(body.milestones)
            ? body.milestones.map((m) => ({ title: String(m.title || ""), pairCount: Number(m.pairCount) || 0, bonusAmountOrPercent: Number(m.bonusAmountOrPercent) || 0 }))
            : [],
        },
      },
      { new: true, upsert: true }
    ).lean();
    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    return NextResponse.json({ error: error.message || "সেভ এরর" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    await connectDB();
    const admin = await getAuthenticatedAdmin();
    if (!admin || (admin.role !== "super_admin" && admin.role !== "admin")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস" }, { status: 403 });
    }
    const { userId, isReferralFrozen } = await req.json();
    await User.updateOne({ _id: userId }, { $set: { isReferralFrozen: Boolean(isReferralFrozen) } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message || "আপডেট এরর" }, { status: 500 });
  }
}
