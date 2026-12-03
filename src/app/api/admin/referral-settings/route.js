import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import ReferralSettings from "@/models/ReferralSettings";
import User from "@/models/User";
import Order from "@/models/Order";

const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "division_admin",
  "district_admin",
  "upazila_admin",
  "union_admin",
];
const isSuperRole = (role) => role === "super_admin" || role === "admin";

async function getAdmin() {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET),
    );
    if (!ADMIN_ROLES.includes(payload.role)) return null;
    return await User.findById(payload.userId || payload.id)
      .select("name role division district upazila union")
      .lean();
  } catch {
    return null;
  }
}

function getAreaFilter(admin) {
  if (!admin) return { _id: null };
  if (isSuperRole(admin.role)) return {};
  const f = {};
  if (admin.division) f.division = admin.division;
  if (
    ["district_admin", "upazila_admin", "union_admin"].includes(admin.role) &&
    admin.district
  )
    f.district = admin.district;
  if (["upazila_admin", "union_admin"].includes(admin.role) && admin.upazila)
    f.upazila = admin.upazila;
  if (admin.role === "union_admin" && admin.union) f.union = admin.union;
  return Object.keys(f).length ? f : { _id: null };
}

async function getBinaryTree(userId, areaFilter) {
  const [root, settings] = await Promise.all([
    User.findOne({ _id: userId, ...areaFilter })
      .populate("referredBy", "name referralCode")
      .select(
        "name phone referralCode division district upazila union rightChild leftChild totalReferralEarned walletBalance isReferralFrozen createdAt referredBy biodata.avatar",
      )
      .lean(),
    ReferralSettings.findOne().sort({ updatedAt: -1 }).lean(),
  ]);
  if (!root) return null;

  const commPercent = Number(settings?.orderCommissionPercent || 0);
  const users = await User.find({ role: "customer" })
    .select(
      "name phone referralCode referredBy division district upazila union rightChild rightCount leftCount createdAt biodata.avatar",
    )
    .lean();
  const map = new Map(users.map((u) => [u._id.toString(), u]));
  const rootId = root._id.toString();

  const walk = (startId, side) => {
    const list = [],
      seen = new Set();
    let curr = startId?.toString();
    while (curr && !seen.has(curr) && list.length < 200) {
      seen.add(curr);
      const m = map.get(curr);
      if (!m) break;
      if (m.referredBy?.toString() === rootId) {
        list.push({
          id: m._id.toString(),
          name: m.name,
          phone: m.phone || "",
          avatar: m.biodata?.avatar || "",
          referralCode: m.referralCode || "",
          side,
          serialNo: list.length + 1,
          area: [m.union, m.upazila, m.district, m.division]
            .filter(Boolean)
            .join(", "),
          sponsor: `${root.name} (${root.referralCode})`,
          rightCount: Number(m.rightCount || 0),
          leftCount: Number(m.leftCount || 0),
          joinedAt: m.createdAt ? new Date(m.createdAt).toISOString() : null,
          totalPurchase: 0,
          deliveredOrders: 0,
          commissionPercent: commPercent,
          sponsorWillGet: 0,
          commissionEarned: 0,
        });
      }
      curr = m.rightChild?.toString();
    }
    return list;
  };

  const rightChain = walk(root.rightChild, "ডান (Right)");
  const leftChain = walk(root.leftChild, "বাম (Left)");
  const all = [...rightChain, ...leftChain];
  const allUserIds = [rootId, ...all.map((m) => m.id)];

  const objIds = allUserIds
    .filter(mongoose.Types.ObjectId.isValid)
    .map((id) => new mongoose.Types.ObjectId(id));
  const stats = await Order.aggregate([
    {
      $match: {
        customerId: { $in: [...objIds, ...allUserIds] },
        status: "delivered",
      },
    },
    {
      $group: {
        _id: { $toString: "$customerId" },
        totalPurchase: { $sum: { $ifNull: ["$totalAmount", 0] } },
        creditedComm: { $sum: { $ifNull: ["$referralCommissionAmount", 0] } },
        orderCount: { $sum: 1 },
      },
    },
  ]);
  const sMap = new Map(stats.map((s) => [s._id, s]));

  const calcStats = (uid) => {
    const s = sMap.get(uid) || {
      totalPurchase: 0,
      creditedComm: 0,
      orderCount: 0,
    };
    const purchase = Math.round(s.totalPurchase * 100) / 100;
    const willGet = Math.round(((purchase * commPercent) / 100) * 100) / 100;
    return {
      totalPurchase: purchase,
      deliveredOrders: s.orderCount,
      commissionPercent: commPercent,
      sponsorWillGet: willGet,
      commissionEarned: Math.round(s.creditedComm * 100) / 100,
    };
  };

  all.forEach((m) => Object.assign(m, calcStats(m.id)));
  const rootStats = calcStats(rootId);

  return {
    root: {
      id: rootId,
      name: root.name,
      phone: root.phone || "",
      referralCode: root.referralCode || "",
      avatar: root.biodata?.avatar || "",
      area: [root.union, root.upazila, root.district, root.division]
        .filter(Boolean)
        .join(", "),
      sponsor: root.referredBy
        ? `${root.referredBy.name} (${root.referredBy.referralCode})`
        : "সরাসরি (ডাইরেক্ট)",
      joinedAt: root.createdAt ? new Date(root.createdAt).toISOString() : null,
      rightCount: rightChain.length,
      leftCount: leftChain.length,
      ...rootStats,
    },
    rightChain,
    leftChain,
  };
}

export async function GET(req) {
  try {
    await connectDB();
    const admin = await getAdmin();
    if (!admin)
      return NextResponse.json(
        { error: "অননুমোদিত অ্যাক্সেস" },
        { status: 401 },
      );

    const areaFilter = getAreaFilter(admin);
    const userId = new URL(req.url).searchParams.get("userId");

    if (userId) {
      const tree = await getBinaryTree(userId, areaFilter);
      return tree
        ? NextResponse.json({ tree })
        : NextResponse.json({ error: "পাওয়া যায়নি" }, { status: 404 });
    }

    const [settings, users, areaDocs] = await Promise.all([
      ReferralSettings.findOne().sort({ updatedAt: -1 }).lean(),
      User.find({ role: "customer" })
        .select(
          "name phone referralCode referredBy division district upazila union rightChild leftChild rightCount leftCount totalReferralEarned achievedMilestones isReferralFrozen",
        )
        .lean(),
      User.find({ role: "customer", ...areaFilter })
        .select("_id")
        .lean(),
    ]);

    const map = new Map(users.map((u) => [u._id.toString(), u]));
    const allowed = new Set(areaDocs.map((u) => u._id.toString()));

    const countDirect = (startId, ownerId) => {
      let c = 0,
        curr = startId?.toString(),
        seen = new Set();
      while (curr && !seen.has(curr) && c < 500) {
        seen.add(curr);
        const n = map.get(curr);
        if (!n) break;
        if (n.referredBy?.toString() === ownerId) c++;
        curr = n.rightChild?.toString();
      }
      return c;
    };

    const activeMilestones = settings?.milestones || [];

    const topReferrers = users
      .filter(
        (u) =>
          allowed.has(u._id.toString()) &&
          (u.rightChild ||
            u.leftChild ||
            u.rightCount > 0 ||
            u.leftCount > 0 ||
            u.referralCode ||
            Number(u.totalReferralEarned || 0) > 0 ||
            (u.achievedMilestones?.length || 0) > 0),
      )
      .map((u) => {
        const oid = u._id.toString();
        const rCount = countDirect(u.rightChild, oid);
        const lCount = countDirect(u.leftChild, oid);
        const pairs = Math.min(rCount, lCount);

        // ডাটাবেসের achievedMilestones এবং লাইভ পেয়ার অনুযায়ী অর্জিত মাইলস্টোন সিঙ্ক
        const dbAchieved = Array.isArray(u.achievedMilestones)
          ? u.achievedMilestones
          : [];
        const qualifiedCount = activeMilestones.filter(
          (m) => Number(m.pairCount) > 0 && pairs >= Number(m.pairCount),
        ).length;
        const syncedMilestones =
          dbAchieved.length >= qualifiedCount
            ? dbAchieved
            : activeMilestones
                .filter(
                  (m) =>
                    Number(m.pairCount) > 0 && pairs >= Number(m.pairCount),
                )
                .map((m) => m.title);

        return {
          ...u,
          rightCount: rCount,
          leftCount: lCount,
          totalReferralEarned: Number(u.totalReferralEarned || 0),
          achievedMilestones: syncedMilestones,
        };
      })
      .sort(
        (a, b) => b.rightCount + b.leftCount - (a.rightCount + a.leftCount),
      );

    const isSuper = isSuperRole(admin.role);
    return NextResponse.json({
      adminInfo: {
        role: admin.role,
        isSuperAdmin: isSuper,
        areaLabel: isSuper
          ? "সারা বাংলাদেশ (সব এলাকা)"
          : [admin.union, admin.upazila, admin.district, admin.division]
              .filter(Boolean)
              .join(", "),
      },
      settings: settings || {
        isReferralActive: true,
        orderCommissionPercent: 2,
        milestones: [],
      },
      topReferrers,
    });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const admin = await getAdmin();
    if (!admin || !isSuperRole(admin.role))
      return NextResponse.json({ error: "অননুমোদিত" }, { status: 403 });
    const b = await req.json();
    const settings = await ReferralSettings.findOneAndUpdate(
      {},
      {
        $set: {
          isReferralActive: Boolean(b.isReferralActive),
          orderCommissionPercent: Number(b.orderCommissionPercent) || 0,
          milestones: (b.milestones || []).map((m) => ({
            title: String(m.title || ""),
            pairCount: Number(m.pairCount) || 0,
            bonusAmountOrPercent: Number(m.bonusAmountOrPercent) || 0,
          })),
        },
      },
      { new: true, upsert: true },
    ).lean();
    return NextResponse.json({ success: true, settings });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    await connectDB();
    const admin = await getAdmin();
    if (!admin || !isSuperRole(admin.role))
      return NextResponse.json({ error: "অননুমোদিত" }, { status: 403 });
    const { userId, isReferralFrozen } = await req.json();
    await User.updateOne(
      { _id: userId },
      { $set: { isReferralFrozen: Boolean(isReferralFrozen) } },
    );
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
