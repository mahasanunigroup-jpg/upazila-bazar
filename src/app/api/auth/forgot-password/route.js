import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Otp from "@/models/Otp";

export async function POST(req) {
  try {
    const { email } = await req.json();

    if (!email?.trim()) {
      return NextResponse.json(
        { error: "আপনার নিবন্ধিত ইমেইল ঠিকানা দিন" },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    await connectDB();

    const user = await User.findOne({ email: cleanEmail }).select("name email").lean();

    if (!user) {
      return NextResponse.json(
        { error: "এই ইমেইলে কোনো অ্যাকাউন্ট খুঁজে পাওয়া যায়নি!" },
        { status: 404 }
      );
    }

    const token = crypto.randomBytes(24).toString("hex");
    const otpHash = await bcrypt.hash(token, 8);

    await Otp.deleteMany({ email: cleanEmail });
    await Otp.create({ email: cleanEmail, otpHash });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetLink = `${baseUrl}/reset-password?email=${encodeURIComponent(cleanEmail)}&token=${token}`;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_EMAIL.trim(),
        pass: process.env.SMTP_PASS.replace(/\s+/g, ""),
      },
    });

    transporter
      .sendMail({
        from: `"উপজেলা বাজার" <${process.env.SMTP_EMAIL.trim()}>`,
        to: cleanEmail,
        subject: "উপজেলা বাজার - পাসওয়ার্ড রিসেট করুন",
        html: `
          <div style="background-color: #f3f4f6; padding: 24px 12px; font-family: Arial, sans-serif;">
            <table align="center" width="100%" style="max-width: 460px; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
              <tr>
                <td style="background: #f97316; padding: 20px; text-align: center; color: #ffffff;">
                  <h2 style="margin: 0; font-size: 20px;">🛒 উপজেলা বাজার</h2>
                </td>
              </tr>
              <tr>
                <td style="padding: 26px 22px; text-align: center;">
                  <p style="margin: 0 0 10px; color: #111827; font-size: 15px; text-align: left;">
                    আসসালামু আলাইকুম <strong>${user.name || "সম্মানিত গ্রাহক"}</strong>,
                  </p>
                  <p style="margin: 0 0 22px; color: #4b5563; font-size: 14px; line-height: 1.6; text-align: left;">
                    আপনার পাসওয়ার্ড পরিবর্তন করার অনুরোধ পাওয়া গেছে। নতুন পাসওয়ার্ড সেট করতে নিচের বাটনে ক্লিক করুন:
                  </p>
                  <a href="${resetLink}" style="display: inline-block; background-color: #f97316; color: #ffffff; font-size: 15px; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 10px;">
                    🔑 নতুন পাসওয়ার্ড সেট করুন
                  </a>
                  <p style="margin: 20px 0 0; color: #9ca3af; font-size: 11px;">
                    এই লিংকটি আগামী ৫ মিনিটের জন্য কার্যকর থাকবে। আপনি অনুরোধ না করলে ইমেইলটি উপেক্ষা করুন।
                  </p>
                </td>
              </tr>
            </table>
          </div>
        `,
      })
      .catch((err) => console.error("Reset Mail Error:", err));

    return NextResponse.json(
      { success: true, message: "আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে! ইনবক্স চেক করুন।" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json(
      { error: "সমস্যা হয়েছে: " + error.message },
      { status: 500 }
    );
  }
}
