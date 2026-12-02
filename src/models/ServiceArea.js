import mongoose from "mongoose";

const ServiceAreaSchema = new mongoose.Schema(
  {
    division: { type: String, required: true, trim: true },
    district: { type: String, default: "", trim: true }, // খালি = পুরো বিভাগ চালু
    upazila: { type: String, default: "", trim: true },  // খালি = পুরো জেলা চালু
    union: { type: String, default: "", trim: true },    // খালি = পুরো উপজেলা চালু
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

ServiceAreaSchema.index({ division: 1, district: 1, upazila: 1, union: 1 }, { unique: true });

export default mongoose.models.ServiceArea || mongoose.model("ServiceArea", ServiceAreaSchema);
