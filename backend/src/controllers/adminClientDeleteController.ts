import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";

import User from "../models/User.js";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import Payment from "../models/Payment.js";
import Subscription from "../models/Subscription.js";
import Support from "../models/Support.js";

import { isDatabaseConnected } from "../config/database.js";

// ==========================================
// DELETE ADMIN CLIENT
// DELETE /api/v1/admin/clients/:clientId
// ==========================================

export async function deleteAdminClient(
   req: Request,
   res: Response
): Promise<void> {
   try {
      // ADMIN AUTHORIZATION
      if (req.user?.role !== "admin") {
         res.status(403).json({
            success: false,
            message: "Admin access required.",
         });
         return;
      }

      // DATABASE CONNECTION CHECK
      if (!isDatabaseConnected()) {
         res.status(503).json({
            success: false,
            message: "Database is currently unavailable.",
         });
         return;
      }

      // CLIENT ID
      const clientId = String(req.params.clientId ?? "");

      if (!isValidObjectId(clientId)) {
         res.status(400).json({
            success: false,
            message: "Invalid client ID.",
         });
         return;
      }

      // FIND CLIENT
      const client = await User.findOne({
         _id: clientId,
         role: "client",
      })
         .select("_id firstName lastName email")
         .lean();

      if (!client) {
         res.status(404).json({
            success: false,
            message: "Client account not found.",
         });
         return;
      }

      // CHECK LINKED BUSINESS RECORDS
      // Existing financial and project history must be preserved.

      const [
         projects,
         invoices,
         payments,
         subscriptions,
         supportTickets,
      ] = await Promise.all([
         Project.countDocuments({ client: clientId }),
         Invoice.countDocuments({ client: clientId }),
         Payment.countDocuments({ client: clientId }),
         Subscription.countDocuments({ client: clientId }),
         Support.countDocuments({ client: clientId }),
      ]);

      const linkedRecords = {
         projects,
         invoices,
         payments,
         subscriptions,
         supportTickets,
      };

      const totalLinkedRecords = Object.values(
         linkedRecords
      ).reduce((total, count) => total + count, 0);

      // BLOCK PERMANENT DELETION IF HISTORY EXISTS
      if (totalLinkedRecords > 0) {
         res.status(409).json({
            success: false,
            message:
               "This client has linked business records. Suspend the account instead of permanently deleting it, so project, billing and support history remains intact.",
            data: {
               clientId,
               linkedRecords,
               totalLinkedRecords,
            },
         });
         return;
      }

      // DELETE ONLY THE CLIENT ACCOUNT
      const deletedClient = await User.findOneAndDelete({
         _id: clientId,
         role: "client",
      })
         .select("_id firstName lastName email")
         .lean();

      if (!deletedClient) {
         res.status(404).json({
            success: false,
            message: "Client account was not found or was already deleted.",
         });
         return;
      }

      // SUCCESS RESPONSE
      res.status(200).json({
         success: true,
         message: "Client account permanently deleted successfully.",
         data: {
            client: {
               id: String(deletedClient._id),
               name: `${deletedClient.firstName ?? ""} ${deletedClient.lastName ?? ""
                  }`.trim(),
               email: deletedClient.email,
            },
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Delete admin client error"
      );

      res.status(500).json({
         success: false,
         message: "Unable to delete client account right now.",
      });
   }
}


