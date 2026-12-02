import mongoose from "mongoose";

const CommissionLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["order_commission", "manual_bonus", "manual_deduct"], required: true },
  amount: { type: Number, required: true },
  note: { type: String, trim: true, default: "" },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });

export default mongoose.models.CommissionLog || mongoose.model("CommissionLog", CommissionLogSchema);
