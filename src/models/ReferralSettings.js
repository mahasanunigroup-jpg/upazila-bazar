import mongoose from "mongoose";

const referralSettingsSchema = new mongoose.Schema(
  {
    isReferralActive: { type: Boolean, default: true },
    orderCommissionPercent: { type: Number, default: 2 },
    milestones: [
      {
        pairCount: { type: Number, required: true },
        bonusAmountOrPercent: { type: Number, required: true },
        title: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

const ReferralSettings =
  mongoose.models.ReferralSettings ||
  mongoose.model("ReferralSettings", referralSettingsSchema);

export default ReferralSettings;
