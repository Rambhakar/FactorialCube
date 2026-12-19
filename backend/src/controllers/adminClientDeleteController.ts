import type { Request, Response } from "express";
import mongoose, { isValidObjectId, type ClientSession } from "mongoose";

import User from "../models/User.js";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import Payment from "../models/Payment.js";
import Subscription from "../models/Subscription.js";
import Support from "../models/Support.js";
import { isDatabaseConnected } from "../config/database.js";

type DeleteSummary = {
   payments: number;
   invoices: number;
   subscriptions: number;
   supportTickets: number;
   projects: number;
   clients: number;
};

function isTransactionUnsupported(error: unknown): boolean {
   if (!error || typeof error !== "object") return false;

   const candidate = error as {
      code?: number;
      codeName?: string;
      message?: string;
   };

   const message = String(candidate.message ?? "");

   return (
      (candidate.code === 20 || candidate.codeName === "IllegalOperation") &&
      /transaction/i.test(message)
   ) || /Transaction numbers are only allowed on a replica set member or mongos/i.test(message);
}

/**
 * Permanently deletes a client and the business records directly linked to it.
 *
 * Delete order matters:
 * 1. Payments (they reference invoices/projects)
 * 2. Invoices, subscriptions and support tickets
 * 3. Projects
 * 4. Client account (always last)
 *
 * Uses a MongoDB transaction when the database supports it. For a standalone
 * local MongoDB server, it falls back to ordered, idempotent deleteMany calls.
 * In fallback mode, if a step fails, the client account is retained and the
 * endpoint can safely be retried to finish the remaining cleanup.
 *
 * DELETE /api/v1/admin/clients/:clientId
 */
export async function deleteAdminClient(
   req: Request,
   res: Response
): Promise<void> {
   if (req.user?.role !== "admin") {
      res.status(403).json({
         success: false,
         message: "Admin access required.",
      });
      return;
   }

   if (!isDatabaseConnected()) {
      res.status(503).json({
         success: false,
         message: "Database is currently unavailable.",
      });
      return;
   }

   const clientId = String(req.params.clientId ?? "");

   if (!isValidObjectId(clientId)) {
      res.status(400).json({
         success: false,
         message: "Invalid client ID.",
      });
      return;
   }

   const objectId = new mongoose.Types.ObjectId(clientId);

   try {
      const client = await User.findOne({
         _id: objectId,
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

      const createEmptySummary = (): DeleteSummary => ({
         payments: 0,
         invoices: 0,
         subscriptions: 0,
         supportTickets: 0,
         projects: 0,
         clients: 0,
      });

      const summary = createEmptySummary();

      const deleteInOrder = async (session?: ClientSession) => {
         const options = session ? { session } : undefined;

         const payments = await Payment.deleteMany({ client: objectId }, options);
         summary.payments = payments.deletedCount ?? 0;

         const invoices = await Invoice.deleteMany({ client: objectId }, options);
         summary.invoices = invoices.deletedCount ?? 0;

         const subscriptions = await Subscription.deleteMany(
            { client: objectId },
            options
         );
         summary.subscriptions = subscriptions.deletedCount ?? 0;

         const supportTickets = await Support.deleteMany(
            { client: objectId },
            options
         );
         summary.supportTickets = supportTickets.deletedCount ?? 0;

         const projects = await Project.deleteMany({ client: objectId }, options);
         summary.projects = projects.deletedCount ?? 0;

         const deletedClient = await User.deleteOne(
            { _id: objectId, role: "client" },
            options
         );
         summary.clients = deletedClient.deletedCount ?? 0;

         if (summary.clients !== 1) {
            throw new Error(
               "Client account was not deleted. The cleanup was stopped for safety."
            );
         }
      };

      let usedTransaction = false;
      const session = await mongoose.startSession();

      try {
         try {
            await session.withTransaction(async () => {
               Object.assign(summary, createEmptySummary());
               await deleteInOrder(session);
            });
            usedTransaction = true;
         } catch (transactionError) {
            if (!isTransactionUnsupported(transactionError)) {
               throw transactionError;
            }

            // Transactions are unavailable on standalone MongoDB. Retry using
            // ordered deletes; the client remains the final operation.
            Object.assign(summary, createEmptySummary());
            await deleteInOrder();
         }
      } finally {
         await session.endSession();
      }

      res.status(200).json({
         success: true,
         message: "Client and linked business records permanently deleted successfully.",
         data: {
            client: {
               id: String(client._id),
               name: `${client.firstName ?? ""} ${client.lastName ?? ""}`.trim(),
               email: client.email,
            },
            deletedRecords: {
               projects: summary.projects,
               invoices: summary.invoices,
               payments: summary.payments,
               subscriptions: summary.subscriptions,
               supportTickets: summary.supportTickets,
            },
            transactionUsed: usedTransaction,
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error, clientId },
         "Cascade delete admin client error"
      );

      res.status(500).json({
         success: false,
         message:
            "Client cleanup could not be completed. The client account is retained when a linked-record deletion fails. Check the server log, then retry the deletion.",
      });
   }
}
