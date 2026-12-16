import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

async function seedAdmin() {
   try {
      const mongoUri = process.env.MONGODB_URI;

      if (!mongoUri) {
         throw new Error("MONGODB_URI is missing in .env");
      }

      await mongoose.connect(mongoUri);

      const email = (
         process.env.ADMIN_EMAIL || "FactorialCube@gmail.com"
      ).trim().toLowerCase();

      const password = process.env.ADMIN_PASSWORD;

      if (!password || password.length < 12) {
         throw new Error(
            "Set ADMIN_PASSWORD in .env with at least 12 characters."
         );
      }

      const existingAdmin = await User.findOne({ email });

      if (existingAdmin) {
         existingAdmin.firstName = "FactorialCube";
         existingAdmin.lastName = "Admin";
         existingAdmin.role = "admin";
         existingAdmin.status = "active";

         // Existing password is not changed.
         await existingAdmin.save();

         console.log("Existing account updated with admin access.");
      } else {
         await User.create({
            firstName: "FactorialCube",
            lastName: "Admin",
            email,
            password,
            role: "admin",
            status: "active",
         });

         console.log("Admin account created successfully.");
      }

      console.log("Admin email:", email);
   } catch (error) {
      console.error("Admin creation failed:", error);
      process.exitCode = 1;
   } finally {
      await mongoose.disconnect();
   }
}

void seedAdmin();