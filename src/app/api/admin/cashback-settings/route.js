import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import PlatformSetting from "@/models/PlatformSetting";
import { verifyAdmin } from "@/lib/adminAuth";

export async function PATCH(req) {
  try {
    const admin = await verifyAdmin();
    if (!admin || (admin.role !== "admin" && admin.role !== "super_admin")) {
      return NextResponse.json({ message: "অনুমতি নেই" }, { status: 403 });
    }

    const body = await req.json();
    const isCashbackEnabled = Boolean(body.isCashbackEnabled);
    const sharePercent = Math.min(
      100,
      Math.max(0, Number(body.customerCashbackSharePercent ?? 20))
    );

    await connectDB();

    const updated = await PlatformSetting.findOneAndUpdate(
      { key: "global_settings" },
      {
        $set: {
          isCashbackEnabled,
          customerCashbackSharePercent: sharePercent,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      success: true,
      settings: {
        isCashbackEnabled: updated.isCashbackEnabled,
        customerCashbackSharePercent: updated.customerCashbackSharePercent,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "সেটিংস আপডেট ব্যর্থ হয়েছে" },
      { status: 500 }
    );
  }
}
