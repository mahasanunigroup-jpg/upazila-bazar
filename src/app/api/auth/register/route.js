import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Otp from "@/models/Otp";
import { placeUserInBinaryTree } from "@/app/utils/binaryPlacement";
import { checkServiceArea } from "@/lib/checkServiceArea";
import { getAutoDivision } from "@/utils/bdDivisionMap";

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const {
      name,
      email,
      phone,
      password,
      role,
      shopName,
      marketName,
      division,
      district,
      upazila,
      union,
      moholla,
      address,
      otp,
      referralCode,
    } = body;

    if (!name || !password || !email || !phone) {
      return NextResponse.json(
        { error: "নাম, ইমেইল, মোবাইল নম্বর এবং পাসওয়ার্ড আবশ্যক" },
        { status: 400 }
      );
    }

    if (!otp || !otp.toString().trim()) {
      return NextResponse.json(
        { error: "ভেরিফিকেশন টোকেন পাওয়া যায়নি!" },
        { status: 400 }
      );
    }

    if (role === "seller" && (!shopName?.trim() || !marketName?.trim())) {
      return NextResponse.json(
        { error: "দোকানদার অ্যাকাউন্টের জন্য দোকানের নাম এবং বাজারের নাম আবশ্যক" },
        { status: 400 }
      );
    }

    // এরিয়া-ভিত্তিক সার্ভিস ON/OFF যাচাই
    const resolvedDivision = division || (district ? getAutoDivision(district) : "");
    const areaCheck = await checkServiceArea({
      division: resolvedDivision,
      district: district || "",
      upazila: upazila || "",
      union: union || "",
    });

    if (!areaCheck.allowed) {
      return NextResponse.json({ error: areaCheck.message }, { status: 403 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }],
    }).lean();

    if (existingUser) {
      return NextResponse.json(
        { error: "এই ইমেইল বা ফোন নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const finalMarket = (marketName || moholla || "").trim();
    const finalRole = role || "customer";

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: hashedPassword,
      role: finalRole,
      accountType: finalRole === "customer" ? "corporate" : "regular",
      shopName: finalRole === "seller" ? shopName.trim() : "",
      marketName: finalRole === "seller" ? finalMarket : "",
      division: resolvedDivision,
      district: district || "",
      upazila: upazila || "",
      union: union || "",
      moholla: finalMarket,
      address: address ? address.trim() : "",
    });

    if (finalRole === "customer" && referralCode?.trim()) {
      await placeUserInBinaryTree(user._id, referralCode.trim());
    }

    await Otp.deleteMany({ email: cleanEmail });

    return NextResponse.json(
      {
        message: "নিবন্ধন সফল হয়েছে! এখন লগইন করুন।",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          accountType: user.accountType,
          referralCode: user.referralCode || "",
          shopName: user.shopName,
          marketName: user.marketName,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register Error:", error);
    return NextResponse.json(
      { error: "রেজিস্ট্রেশন করতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
