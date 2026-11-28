import mongoose from "mongoose";

const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global_settings", unique: true },
    isCashbackEnabled: { type: Boolean, default: true },
    customerCashbackSharePercent: {
      type: Number,
      default: 20,
      min: 0,
      max: 100,
    },
    minOrderForCashback: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

const PlatformSetting =
  mongoose.models.PlatformSetting ||
  mongoose.model("PlatformSetting", platformSettingSchema);

export default PlatformSetting;
