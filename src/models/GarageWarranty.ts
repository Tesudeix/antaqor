import mongoose, { Schema, Document, Model } from "mongoose";

// 76 GARAGE (/sample#warranty) — баталгааны карт. expiresAt хоосон = насан туршийн.
export interface IGarageWarranty extends Document {
  _id: mongoose.Types.ObjectId;
  code: string;
  film: string;
  installedAt: string; // YYYY-MM-DD
  expiresAt: string;
}

const GarageWarrantySchema = new Schema<IGarageWarranty>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 32 },
    film: { type: String, required: true, maxlength: 80 },
    installedAt: { type: String, required: true },
    expiresAt: { type: String, default: "" },
  },
  { timestamps: true }
);

const GarageWarranty: Model<IGarageWarranty> =
  mongoose.models.GarageWarranty || mongoose.model<IGarageWarranty>("GarageWarranty", GarageWarrantySchema);

export default GarageWarranty;
