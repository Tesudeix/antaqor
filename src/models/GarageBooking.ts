import mongoose, { Schema, Document, Model } from "mongoose";

// 76 GARAGE (/sample) — цаг захиалах хүсэлт. Утсаар баталгаажих хүртэл "new".
export interface IGarageBooking extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  date: string; // YYYY-MM-DD, Улаанбаатарын цагаар
  time: string; // HH:00
  service: "wrap" | "ppf";
  car: string;
  film: string;
  note: string;
  status: "new" | "called";
  createdAt: Date;
}

const GarageBookingSchema = new Schema<IGarageBooking>(
  {
    name: { type: String, required: true, maxlength: 80 },
    phone: { type: String, required: true, maxlength: 8 },
    date: { type: String, required: true },
    time: { type: String, required: true },
    service: { type: String, enum: ["wrap", "ppf"], default: "wrap" },
    car: { type: String, default: "", maxlength: 80 },
    film: { type: String, default: "", maxlength: 80 },
    note: { type: String, default: "", maxlength: 500 },
    status: { type: String, enum: ["new", "called"], default: "new" },
  },
  { timestamps: true }
);
GarageBookingSchema.index({ createdAt: -1 });

const GarageBooking: Model<IGarageBooking> =
  mongoose.models.GarageBooking || mongoose.model<IGarageBooking>("GarageBooking", GarageBookingSchema);

export default GarageBooking;
