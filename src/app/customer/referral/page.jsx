import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import connectDB from "@/lib/db";
import User from "@/models/User";
import CustomerTopBar from "@/components/customer/CustomerTopBar";
import CustomerReferralCard from "@/components/customer/CustomerReferralCard";
import BinaryTreeView from "@/components/customer/BinaryTreeView";

async function getChainList(startUserId) {
  const list = [];
  let currentId = startUserId;
  let safety = 0;

  while (currentId && safety < 50) {
    const member = await User.findById(currentId)
      .select("name referralCode rightChild biodata.avatar")
      .lean();
    if (!member) break;

    list.push({
      id: member._id.toString(),
      name: member.name,
      avatar: member.biodata?.avatar || "",
      referralCode: member.referralCode || "",
    });

    currentId = member.rightChild || null;
    safety++;
  }
  return list;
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
    .select("name role accountType referralCode rightCount leftCount totalReferralEarned rightChild leftChild biodata.avatar")
    .lean();

  if (!user || user.role !== "customer") redirect("/login");

  if (!user.referralCode) {
    user.referralCode = `UB${Math.floor(100 + Math.random() * 900)}`;
    await User.updateOne({ _id: user._id }, { $set: { referralCode: user.referralCode } });
  }

  const [rightChain, leftChain] = await Promise.all([
    getChainList(user.rightChild),
    getChainList(user.leftChild),
  ]);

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
    rightCount: Number(user.rightCount || 0),
    leftCount: Number(user.leftCount || 0),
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
    <Suspense fallback={<div className="p-6 max-w-5xl mx-auto"><div className="h-64 rounded-xl bg-gray-100 animate-pulse" /></div>}>
      <ReferralContent />
    </Suspense>
  );
}
