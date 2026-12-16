import { Schema, model, models } from "mongoose";

const clientPreferenceSchema = new Schema(
   {
      user: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         unique: true,
         index: true,
      },
      language: {
         type: String,
         enum: ["English", "Hindi"],
         default: "English",
      },
      timezone: {
         type: String,
         default: "Asia/Kolkata",
      },
      dateFormat: {
         type: String,
         enum: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"],
         default: "DD/MM/YYYY",
      },
      notifications: {
         email: { type: Boolean, default: true },
         projects: { type: Boolean, default: true },
         invoices: { type: Boolean, default: true },
         support: { type: Boolean, default: true },
         marketing: { type: Boolean, default: false },
      },
   },
   { timestamps: true }
);

const ClientPreference =
   models.ClientPreference ||
   model("ClientPreference", clientPreferenceSchema);

export default ClientPreference;