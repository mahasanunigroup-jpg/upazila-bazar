import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Otp from "@/models/Otp";

export async function POST(req) {
  try {
    const { email, token, newPassword } = await req.json();

    if (!email || !token || !newPassword) {
      return NextResponse.json(
        { error: "সব তথ্য সঠিকভাবে প্রদান করুন" },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে" },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    await connectDB();

    const otpRecord = await Otp.findOne({ email: cleanEmail });
    if (!otpRecord) {
      return NextResponse.json(
        { error: "রিসেট লিংকটির মেয়াদ শেষ হয়ে গেছে বা অবৈধ!" },
        { status: 400 }
      );
    }

    const isValid = await bcrypt.compare(token, otpRecord.otpHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "অবৈধ সিকিউরিটি টোকেন!" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await User.findOneAndUpdate(
      { email: cleanEmail },
      { $set: { password: hashedPassword } }
    );

    await Otp.deleteMany({ email: cleanEmail });

    return NextResponse.json(
      { success: true, message: "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন লগইন করুন।" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json(
      { error: "পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে: " + error.message },
      { status: 500 }
    );
  }
}
