import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";
import CustomerTopBar from "@/components/customer/CustomerTopBar";
import CustomerReferralCard from "@/components/customer/CustomerReferralCard";
import BinaryTreeView from "@/components/customer/BinaryTreeView";

async function buildFastChains(rootUser) {
  const selectFields =
    "name phone referralCode referredBy rightChild rightCount leftCount createdAt biodata.avatar";

  const allRelated = await User.find({
    $or: [
      { referredBy: rootUser._id },
      { _id: { $in: [rootUser.rightChild, rootUser.leftChild].filter(Boolean) } },
    ],
  })
    .select(selectFields)
    .lean();

  const userMap = new Map(allRelated.map((u) => [u._id.toString(), u]));

  const traverse = async (startId, sideLabel) => {
    const list = [];
    let currentId = startId ? startId.toString() : null;
    let safety = 0;

    while (currentId && safety < 100) {
      let member = userMap.get(currentId);
      if (!member) {
        member = await User.findById(currentId).select(selectFields).lean();
      }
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

      currentId = member.rightChild ? member.rightChild.toString() : null;
      safety++;
    }
    return list;
  };

  const [rightChain, leftChain] = await Promise.all([
    traverse(rootUser.rightChild, "ডান (Right)"),
    traverse(rootUser.leftChild, "বাম (Left)"),
  ]);

  // ১টি সুপার-ফাস্ট Aggregate কুয়েরিতে প্রতিটি সদস্যের অর্ডার ও কমিশন বের করা
  const allMemberIds = [...rightChain, ...leftChain].map((m) => m.id);

  if (allMemberIds.length > 0) {
    const objectIds = allMemberIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const stats = await Order.aggregate([
      {
        $match: {
          customerId: { $in: [...objectIds, ...allMemberIds] },
          $or: [
            { isReferralCommissionCredited: true },
            { referralCommissionAmount: { $gt: 0 } },
          ],
        },
      },
      {
        $group: {
          _id: { $toString: "$customerId" },
          totalCommission: { $sum: { $ifNull: ["$referralCommissionAmount", 0] } },
          orderCount: { $sum: 1 },
        },
      },
    ]);

    const statsMap = new Map(
      stats.map((s) => [
        s._id,
        {
          totalCommission: Math.round(s.totalCommission * 100) / 100,
          orderCount: s.orderCount,
        },
      ])
    );

    for (const m of [...rightChain, ...leftChain]) {
      const st = statsMap.get(m.id);
      if (st) {
        m.commissionEarned = st.totalCommission;
        m.deliveredOrders = st.orderCount;
      }
    }
  }

  return { rightChain, leftChain };
}

async function ReferralContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect("/login");

  let userId;
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    userId = payload.userId || payload.id;
  } catch {
    redirect("/login");
  }

  await connectDB();
  const user = await User.findById(userId)
    .select(
      "name role accountType referralCode rightCount leftCount totalReferralEarned rightChild leftChild biodata.avatar"
    )
    .lean();

  if (!user || user.role !== "customer") redirect("/login");

  if (!user.referralCode) {
    user.referralCode = `UB${Math.floor(100 + Math.random() * 900)}`;
    await User.updateOne({ _id: user._id }, { $set: { referralCode: user.referralCode } });
  }

  const { rightChain, leftChain } = await buildFastChains(user);

  const actualRight = rightChain.length;
  const actualLeft = leftChain.length;
  if (actualRight !== (user.rightCount || 0) || actualLeft !== (user.leftCount || 0)) {
    await User.updateOne(
      { _id: user._id },
      { $set: { rightCount: actualRight, leftCount: actualLeft } }
    );
  }

  const treeData = {
    root: {
      name: user.name,
      referralCode: user.referralCode,
      avatar: user.biodata?.avatar || "",
    },
    rightChain,
    leftChain,
  };

  const safeCustomer = {
    name: user.name,
    role: user.role,
    accountType: user.accountType || "corporate",
    referralCode: user.referralCode,
    rightCount: actualRight,
    leftCount: actualLeft,
    totalReferralEarned: Number(user.totalReferralEarned || 0),
  };

  return (
    <>
      <CustomerTopBar customer={safeCustomer} />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-6 pt-6 pb-12">
        <Link
          href="/customer/dashboard"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ড্যাশবোর্ডে ফিরুন</span>
        </Link>

        <CustomerReferralCard customer={safeCustomer} />
        <BinaryTreeView tree={treeData} />
      </div>
    </>
  );
}

export default function CustomerReferralPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-5xl mx-auto">
          <div className="h-64 rounded-xl bg-gray-100 animate-pulse" />
        </div>
      }
    >
      <ReferralContent />
    </Suspense>
  );
}
