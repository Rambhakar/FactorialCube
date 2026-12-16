
import type { Request, Response } from "express";
import mongoose, { isValidObjectId, type Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";

// Keep this union aligned with InvoiceStatus in the Invoice model.
type InvoiceStatus = "draft" | "sent" | "partially_paid" | "paid" | "overdue" | "cancelled";
import { env } from "../config/env.js";


import {
   createRazorpayOrder,
   verifyRazorpayPaymentSignature,
   fetchRazorpayPayment,
} from "../services/razorpayService.js";

import {
   createPhonePePayment,
   getPhonePeOrderStatus,
} from "../services/phonepeService.js";

// ==========================================
// VALIDATION
// ==========================================

const offlinePaymentSchema = z.object({
   invoiceId: z.string().refine(isValidObjectId),
   amount: z.number().positive().max(100000000),
   method: z.enum(["cash", "bank_transfer"]),
   transactionReference: z.string().trim().max(150).optional(),
   notes: z.string().trim().max(2000).optional(),
});

const onlinePaymentSchema = z.object({
   invoiceId: z.string().refine(isValidObjectId),
   amount: z.number().positive().max(100000000),
   method: z.enum(["phonepe", "razorpay"]),
});

const onlineVerificationSchema = z.object({
   paymentId: z.string().refine(isValidObjectId),
   razorpayOrderId: z.string().optional(),
   razorpayPaymentId: z.string().optional(),
   razorpaySignature: z.string().optional(),
});

// ==========================================
// HELPERS
// ==========================================

function isAdmin(req: Request, res: Response): boolean {
   if (req.user?.role !== "admin") {
      res.status(403).json({
         success: false,
         message: "Admin access required.",
      });
      return false;
   }
   return true;
}

function getPaymentId(req: Request): string {
   return String(req.params.paymentId ?? "");
}

function generatePaymentNumber(): string {
   const year = new Date().getFullYear();
   const random = randomUUID()
      .replace(/-/g, "")
      .slice(0, 10)
      .toUpperCase();

   return `FC-PAY-${year}-${random}`;
}

function generateReceiptNumber(): string {
   return `FC-RCP-${new Date().getFullYear()}-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 10)
      .toUpperCase()}`;
}

function roundMoney(value: number): number {
   return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getRedirectUrl(paymentId: string): string {
   return `${env.CLIENT_URL.replace(/\/$/, "")}/payment/result?paymentId=${encodeURIComponent(paymentId)}`;
}

// ==========================================
// CREATE ONLINE PAYMENT
// POST /api/v1/payments/create
// ==========================================

export async function createOnlinePayment(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const parsed = onlinePaymentSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid payment details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      const invoice = await Invoice.findOne({
         _id: data.invoiceId,
         client: clientId,
      });

      if (!invoice) {
         res.status(404).json({
            success: false,
            message: "Invoice not found.",
         });
         return;
      }

      if (["draft", "cancelled", "paid"].includes(invoice.status)) {
         res.status(409).json({
            success: false,
            message: "This invoice cannot accept payments.",
         });
         return;
      }

      if (
         !Number.isFinite(data.amount) ||
         data.amount <= 0 ||
         data.amount > invoice.balanceDue
      ) {
         res.status(400).json({
            success: false,
            message: "Invalid amount or amount exceeds invoice balance.",
         });
         return;
      }

      // Both gateways are configured for INR.
      if (invoice.currency !== "INR") {
         res.status(400).json({
            success: false,
            message: "Online payment currently supports INR only.",
         });
         return;
      }

      const payment = await Payment.create({
         paymentNumber: generatePaymentNumber(),
         client: invoice.client,
         invoice: invoice._id,
         project: invoice.project ?? null,
         amount: roundMoney(data.amount),
         currency: invoice.currency,
         method: data.method,
         gateway: data.method,
         status: "pending",
      });

      try {
         const amountInPaise = Math.round(data.amount * 100);

         if (
            !Number.isSafeInteger(amountInPaise) ||
            amountInPaise <= 0
         ) {
            throw new Error("Invalid payment amount.");
         }

         if (data.method === "razorpay") {
            const order = await createRazorpayOrder({
               amount: amountInPaise,
               currency: "INR",
               receipt: payment.paymentNumber,
               notes: {
                  paymentId: String(payment._id),
                  invoiceId: String(invoice._id),
               },
            });

            payment.razorpayOrderId = order.id;
            await payment.save();

            res.status(201).json({
               success: true,
               message: "Razorpay order created.",
               data: {
                  paymentId: payment._id,
                  paymentNumber: payment.paymentNumber,
                  method: "razorpay",
                  amount: payment.amount,
                  currency: payment.currency,
                  orderId: order.id,
                  orderAmount: order.amount,
                  keyId: env.RAZORPAY_KEY_ID,
               },
            });
            return;
         }

         const order = await createPhonePePayment({
            merchantOrderId: payment.paymentNumber,
            amount: amountInPaise,
            redirectUrl: getRedirectUrl(String(payment._id)),
            metaInfo: {
               paymentId: String(payment._id),
               invoiceId: String(invoice._id),
            },
         });

         payment.phonepeOrderId = order.orderId;
         payment.phonepeMerchantOrderId = payment.paymentNumber;

         await payment.save();

         res.status(201).json({
            success: true,
            message: "PhonePe payment created.",
            data: {
               paymentId: payment._id,
               paymentNumber: payment.paymentNumber,
               method: "phonepe",
               amount: payment.amount,
               currency: payment.currency,
               orderId: order.orderId,
               redirectUrl: order.redirectUrl,
               expireAt: order.expireAt,
            },
         });
      } catch (gatewayError) {
         await Payment.updateOne(
            { _id: payment._id, status: "pending" },
            {
               $set: {
                  status: "failed",
                  failureReason:
                     "Payment gateway order creation failed.",
               },
            }
         );

         throw gatewayError;
      }
   } catch (error) {
      req.log?.error(
         { err: error },
         "Create online payment error"
      );

      res.status(502).json({
         success: false,
         message:
            error instanceof Error
               ? error.message
               : "Unable to create online payment.",
      });
   }
}

// ==========================================
// VERIFY ONLINE PAYMENT
// POST /api/v1/payments/verify
// ==========================================

export async function verifyOnlinePayment(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const parsed = onlineVerificationSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid verification details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;

      const payment = await Payment.findOne({
         _id: data.paymentId,
         client: clientId,
         method: { $in: ["phonepe", "razorpay"] },
      }).select("+razorpaySignature");

      if (!payment) {
         res.status(404).json({
            success: false,
            message: "Online payment not found.",
         });
         return;
      }

      if (payment.status === "completed") {
         res.status(200).json({
            success: true,
            message: "Payment already verified.",
            data: { payment },
         });
         return;
      }

      if (payment.status !== "pending") {
         res.status(409).json({
            success: false,
            message: "Payment is not available for verification.",
         });
         return;
      }

      let providerTransactionId: string | undefined;

      // --------------------------------------
      // RAZORPAY VERIFICATION
      // --------------------------------------

      if (payment.method === "razorpay") {
         const orderId = data.razorpayOrderId;
         const paymentId = data.razorpayPaymentId;
         const signature = data.razorpaySignature;

         if (
            !orderId ||
            !paymentId ||
            !signature ||
            orderId !== payment.razorpayOrderId
         ) {
            res.status(400).json({
               success: false,
               message: "Invalid Razorpay verification details.",
            });
            return;
         }

         const signatureValid =
            verifyRazorpayPaymentSignature(
               orderId,
               paymentId,
               signature
            );

         if (!signatureValid) {
            res.status(400).json({
               success: false,
               message: "Razorpay signature verification failed.",
            });
            return;
         }

         const providerPayment =
            await fetchRazorpayPayment(paymentId);

         if (
            providerPayment.order_id !== orderId ||
            providerPayment.status !== "captured" ||
            providerPayment.captured !== true ||
            providerPayment.amount !== Math.round(payment.amount * 100) ||
            providerPayment.currency !== payment.currency
         ) {
            res.status(409).json({
               success: false,
               message: "Razorpay payment is not successfully captured or its details do not match.",
            });
            return;
         }

         providerTransactionId = providerPayment.id;

         payment.razorpayPaymentId = paymentId;
         payment.razorpaySignature = signature;
      }

      // --------------------------------------
      // PHONEPE VERIFICATION
      // --------------------------------------

      if (payment.method === "phonepe") {
         const orderId = payment.phonepeMerchantOrderId;

         if (!orderId) {
            res.status(409).json({
               success: false,
               message: "PhonePe merchant order ID is missing.",
            });
            return;
         }

         const providerOrder =
            await getPhonePeOrderStatus(orderId, true);

         if (
            providerOrder.state !== "COMPLETED" ||
            providerOrder.amount !== Math.round(payment.amount * 100) ||
            providerOrder.merchantOrderId !== orderId
         ) {
            res.status(409).json({
               success: false,
               message: "PhonePe has not confirmed this payment.",
            });
            return;
         }

         const successfulDetail =
            providerOrder.paymentDetails?.find(
               (detail) => detail.state === "COMPLETED"
            );

         providerTransactionId =
            successfulDetail?.transactionId;

         if (!providerTransactionId) {
            res.status(409).json({
               success: false,
               message: "PhonePe transaction details are unavailable.",
            });
            return;
         }

         payment.phonepeTransactionId = providerTransactionId;
         payment.phonepeOrderId = providerOrder.orderId;
      }

      // --------------------------------------
      // RESERVE PAYMENT
      // --------------------------------------

      const reserved = await Payment.findOneAndUpdate(
         {
            _id: payment._id,
            client: clientId,
            status: "pending",
         },
         {
            $set: {
               status: "processing",
               razorpayPaymentId: payment.razorpayPaymentId,
               razorpaySignature: payment.razorpaySignature,
               phonepeOrderId: payment.phonepeOrderId,
               phonepeTransactionId: payment.phonepeTransactionId,
            },
         },
         { new: true }
      );

      if (!reserved) {
         res.status(409).json({
            success: false,
            message: "Payment is already being processed.",
         });
         return;
      }

      // --------------------------------------
      // UPDATE INVOICE
      // --------------------------------------

      const invoice = await Invoice.findOne({
         _id: reserved.invoice,
         client: clientId,
      });

      if (
         !invoice ||
         ["draft", "cancelled", "paid"].includes(invoice.status)
      ) {
         await Payment.updateOne(
            { _id: reserved._id, status: "processing" },
            { $set: { status: "pending" } }
         );

         res.status(409).json({
            success: false,
            message: "Invoice cannot accept this payment.",
         });
         return;
      }

      const amount = Number(reserved.amount);
      const currentPaid = Number(invoice.amountPaid);
      const currentBalance = Number(invoice.balanceDue);

      if (
         !Number.isFinite(amount) ||
         amount <= 0 ||
         !Number.isFinite(currentPaid) ||
         !Number.isFinite(currentBalance) ||
         currentBalance <= 0 ||
         amount > currentBalance
      ) {
         await Payment.updateOne(
            { _id: reserved._id, status: "processing" },
            { $set: { status: "pending" } }
         );

         res.status(409).json({
            success: false,
            message: "Payment amount no longer matches the outstanding invoice balance.",
         });
         return;
      }

      const nextPaid = roundMoney(currentPaid + amount);
      const nextBalance = roundMoney(currentBalance - amount);
      const isFullyPaid = nextBalance <= 0.009;
      const now = new Date();

      const dueDateTime = new Date(invoice.dueDate).getTime();
      const isOverdue =
         Number.isFinite(dueDateTime) && dueDateTime < now.getTime();

      const nextStatus = isFullyPaid
         ? "paid"
         : isOverdue
            ? "overdue"
            : "partially_paid";

      const storedBalance = isFullyPaid ? 0 : nextBalance;

      const invoiceUpdate = await Invoice.updateOne(
         {
            _id: invoice._id,
            client: clientId,
            amountPaid: invoice.amountPaid,
            balanceDue: invoice.balanceDue,
            status: { $nin: ["draft", "cancelled", "paid"] },
         },
         {
            $set: {
               amountPaid: nextPaid,
               balanceDue: storedBalance,
               status: nextStatus,
               paidAt: isFullyPaid ? now : null,
            },
         }
      );

      if (invoiceUpdate.modifiedCount !== 1) {
         await Payment.updateOne(
            { _id: reserved._id, status: "processing" },
            {
               $set: {
                  status: "pending",
                  failureReason: "Invoice changed during payment verification. Manual reconciliation required.",
               },
            }
         );

         res.status(409).json({
            success: false,
            message: "Invoice balance changed. Payment requires reconciliation. Do not retry automatically.",
         });
         return;
      }

      // --------------------------------------
      // FINALIZE PAYMENT
      // --------------------------------------

      const completedPayment = await Payment.findOneAndUpdate(
         {
            _id: reserved._id,
            status: "processing",
         },
         {
            $set: {
               status: "completed",
               paidAt: now,
               verifiedAt: now,
               receiptNumber: generateReceiptNumber(),
               transactionReference: providerTransactionId,
               failureReason: undefined,
            },
         },
         { new: true }
      );

      if (!completedPayment) {
         req.log?.error(
            { paymentId: reserved._id, invoiceId: invoice._id },
            "Online payment finalized invoice but payment record needs reconciliation."
         );

         res.status(500).json({
            success: false,
            message: "Payment verification requires admin reconciliation. Do not retry.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         message: "Online payment verified successfully.",
         data: {
            payment: completedPayment,
            invoice: {
               _id: invoice._id,
               invoiceNumber: invoice.invoiceNumber,
               total: invoice.total,
               amountPaid: nextPaid,
               balanceDue: storedBalance,
               status: nextStatus,
               paidAt: isFullyPaid ? now : null,
            },
         },
      });
   } catch (error) {
      req.log?.error(
         { err: error },
         "Online payment verification error"
      );

      res.status(502).json({
         success: false,
         message: "Unable to verify online payment. Check provider status before retrying.",
      });
   }
}

// ==========================================
// ADMIN: GET ALL PAYMENTS
// ==========================================

export async function getAllPayments(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};

      const allowedStatuses = [
         "pending", "processing", "completed", "failed", "refunded",
      ];

      if (typeof req.query.status === "string") {
         if (!allowedStatuses.includes(req.query.status)) {
            res.status(400).json({
               success: false,
               message: "Invalid payment status.",
            });
            return;
         }
         filter.status = req.query.status;
      }

      const allowedMethods = [
         "phonepe", "razorpay", "cash", "bank_transfer",
      ];

      if (typeof req.query.method === "string") {
         if (!allowedMethods.includes(req.query.method)) {
            res.status(400).json({
               success: false,
               message: "Invalid payment method.",
            });
            return;
         }
         filter.method = req.query.method;
      }

      if (typeof req.query.clientId === "string") {
         if (!isValidObjectId(req.query.clientId)) {
            res.status(400).json({
               success: false,
               message: "Invalid client ID.",
            });
            return;
         }
         filter.client = req.query.clientId;
      }

      const [payments, total] = await Promise.all([
         Payment.find(filter)
            .select("-razorpaySignature -__v")
            .populate("client", "firstName lastName email companyName")
            .populate("invoice", "invoiceNumber total amountPaid balanceDue status")
            .populate("project", "name")
            .populate("verifiedBy", "firstName lastName")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Payment.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            payments,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get payments error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve payments.",
      });
   }
}

// ==========================================
// ADMIN: GET SINGLE PAYMENT
// ==========================================

export async function getPaymentById(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const paymentId = getPaymentId(req);

      if (!isValidObjectId(paymentId)) {
         res.status(400).json({
            success: false,
            message: "Invalid payment ID.",
         });
         return;
      }

      const payment = await Payment.findById(paymentId)
         .select("-razorpaySignature -__v")
         .populate("client", "firstName lastName email companyName")
         .populate("invoice", "invoiceNumber total amountPaid balanceDue status")
         .populate("project", "name")
         .populate("verifiedBy", "firstName lastName");

      if (!payment) {
         res.status(404).json({
            success: false,
            message: "Payment not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { payment },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get payment details error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve payment.",
      });
   }
}

// ==========================================
// ADMIN: RECORD OFFLINE PAYMENT
// ==========================================

export async function recordOfflinePayment(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   try {
      const parsed = offlinePaymentSchema.safeParse(req.body);

      if (!parsed.success) {
         res.status(400).json({
            success: false,
            message: "Invalid offline payment details.",
            errors: parsed.error.flatten().fieldErrors,
         });
         return;
      }

      const data = parsed.data;
      const invoice = await Invoice.findById(data.invoiceId);

      if (!invoice) {
         res.status(404).json({
            success: false,
            message: "Invoice not found.",
         });
         return;
      }

      if (["draft", "cancelled", "paid"].includes(invoice.status)) {
         res.status(409).json({
            success: false,
            message: "Payment cannot be recorded for this invoice status.",
         });
         return;
      }

      if (data.amount > invoice.balanceDue) {
         res.status(400).json({
            success: false,
            message: "Payment amount cannot exceed the outstanding invoice balance.",
         });
         return;
      }

      const payment = await Payment.create({
         paymentNumber: generatePaymentNumber(),
         client: invoice.client,
         invoice: invoice._id,
         project: invoice.project ?? null,
         amount: data.amount,
         currency: invoice.currency,
         method: data.method,
         gateway: "manual",
         status: "pending",
         transactionReference: data.transactionReference,
         notes: data.notes,
      });

      res.status(201).json({
         success: true,
         message: "Offline payment recorded and is awaiting verification.",
         data: { payment },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Record offline payment error");

      res.status(500).json({
         success: false,
         message: "Unable to record offline payment.",
      });
   }
}

// ==========================================
// CLIENT: GET MY PAYMENTS
// ==========================================

export async function getMyPayments(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;

      const filter = { client: clientId };

      const [payments, total] = await Promise.all([
         Payment.find(filter)
            .select("-razorpaySignature -__v")
            .populate("invoice", "invoiceNumber total balanceDue status")
            .populate("project", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

         Payment.countDocuments(filter),
      ]);

      res.status(200).json({
         success: true,
         data: {
            payments,
            pagination: {
               total,
               page,
               limit,
               totalPages: Math.ceil(total / limit),
            },
         },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client payments error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve your payments.",
      });
   }
}

// ==========================================
// CLIENT: GET MY SINGLE PAYMENT
// ==========================================

export async function getMyPaymentById(
   req: Request,
   res: Response
): Promise<void> {
   try {
      const clientId = req.user?.id;
      const paymentId = getPaymentId(req);

      if (!clientId || !isValidObjectId(clientId)) {
         res.status(401).json({
            success: false,
            message: "Authentication required.",
         });
         return;
      }

      if (!isValidObjectId(paymentId)) {
         res.status(400).json({
            success: false,
            message: "Invalid payment ID.",
         });
         return;
      }

      const payment = await Payment.findOne({
         _id: paymentId,
         client: clientId,
      })
         .select("-razorpaySignature -__v")
         .populate("invoice", "invoiceNumber total amountPaid balanceDue status")
         .populate("project", "name");

      if (!payment) {
         res.status(404).json({
            success: false,
            message: "Payment not found.",
         });
         return;
      }

      res.status(200).json({
         success: true,
         data: { payment },
      });
   } catch (error) {
      req.log?.error({ err: error }, "Get client payment error");

      res.status(500).json({
         success: false,
         message: "Unable to retrieve payment.",
      });
   }
}

// ==========================================
// ADMIN: VERIFY OFFLINE PAYMENT
// ==========================================

export async function verifyOfflinePayment(
   req: Request,
   res: Response
): Promise<void> {
   if (!isAdmin(req, res)) return;

   const paymentId = getPaymentId(req);
   const adminId = req.user?.id;

   if (!isValidObjectId(paymentId)) {
      res.status(400).json({
         success: false,
         message: "Invalid payment ID.",
      });
      return;
   }

   if (!adminId || !isValidObjectId(adminId)) {
      res.status(401).json({
         success: false,
         message: "Valid admin authentication is required.",
      });
      return;
   }

   let reservedPaymentId: mongoose.Types.ObjectId | null = null;
   let invoiceSnapshot: {
      _id: Types.ObjectId;
      amountPaid: number;
      balanceDue: number;
      status: InvoiceStatus;
      paidAt: Date | null;
   } | null = null;

   let expected: {
      amountPaid: number;
      balanceDue: number;
      status: InvoiceStatus;
   } | null = null;

   let invoiceApplied = false;
   let paymentFinalized = false;

   const releaseReservation = async () => {
      if (!reservedPaymentId) return;

      await Payment.updateOne(
         { _id: reservedPaymentId, status: "processing" },
         { $set: { status: "pending" } }
      );
   };

   const rollbackInvoice = async (): Promise<boolean> => {
      if (!invoiceApplied || !invoiceSnapshot || !expected) {
         return true;
      }

      const result = await Invoice.updateOne(
         {
            _id: invoiceSnapshot._id,
            amountPaid: expected.amountPaid,
            balanceDue: expected.balanceDue,
            status: expected.status,
         },
         {
            $set: {
               amountPaid: invoiceSnapshot.amountPaid,
               balanceDue: invoiceSnapshot.balanceDue,
               status: invoiceSnapshot.status,
               paidAt: invoiceSnapshot.paidAt,
            },
         }
      );

      return result.modifiedCount === 1;
   };

   try {
      const payment = await Payment.findOneAndUpdate(
         {
            _id: paymentId,
            status: "pending",
            method: { $in: ["cash", "bank_transfer"] },
         },
         { $set: { status: "processing" } },
         { new: true, runValidators: true }
      );

      if (!payment) {
         const existing = await Payment.findById(paymentId)
            .select("status method")
            .lean();

         if (!existing) {
            res.status(404).json({
               success: false,
               message: "Payment not found.",
            });
            return;
         }

         res.status(409).json({
            success: false,
            message:
               existing.status === "completed"
                  ? "Payment already verified."
                  : "Only pending cash or bank-transfer payments can be verified.",
         });
         return;
      }

      reservedPaymentId = payment._id as mongoose.Types.ObjectId;

      const invoice = await Invoice.findOne({
         _id: payment.invoice,
         client: payment.client,
      });

      if (
         !invoice ||
         ["draft", "cancelled", "paid"].includes(invoice.status)
      ) {
         await releaseReservation();
         reservedPaymentId = null;

         res.status(409).json({
            success: false,
            message: "Invoice cannot accept this payment.",
         });
         return;
      }

      const amount = Number(payment.amount);
      const currentPaid = Number(invoice.amountPaid);
      const currentBalance = Number(invoice.balanceDue);

      if (
         !Number.isFinite(amount) ||
         amount <= 0 ||
         !Number.isFinite(currentPaid) ||
         !Number.isFinite(currentBalance) ||
         currentBalance <= 0 ||
         amount > currentBalance
      ) {
         await releaseReservation();
         reservedPaymentId = null;

         res.status(409).json({
            success: false,
            message: "Invalid payment amount or invoice balance.",
         });
         return;
      }

      const nextPaid = roundMoney(currentPaid + amount);
      const nextBalance = roundMoney(currentBalance - amount);
      const isFullyPaid = nextBalance <= 0.009;
      const now = new Date();

      const dueDateTime = new Date(invoice.dueDate).getTime();
      const isOverdue =
         Number.isFinite(dueDateTime) && dueDateTime < now.getTime();

      const nextStatus = isFullyPaid
         ? "paid"
         : isOverdue
            ? "overdue"
            : "partially_paid";

      const storedBalance = isFullyPaid ? 0 : nextBalance;

      invoiceSnapshot = {
         _id: invoice._id,
         amountPaid: invoice.amountPaid,
         balanceDue: invoice.balanceDue,
         status: invoice.status,
         paidAt: invoice.paidAt ?? null,
      };

      expected = {
         amountPaid: nextPaid,
         balanceDue: storedBalance,
         status: nextStatus,
      };

      const invoiceUpdate = await Invoice.updateOne(
         {
            _id: invoice._id,
            client: payment.client,
            amountPaid: invoice.amountPaid,
            balanceDue: invoice.balanceDue,
            status: { $nin: ["draft", "cancelled", "paid"] },
         },
         {
            $set: {
               amountPaid: nextPaid,
               balanceDue: storedBalance,
               status: nextStatus,
               paidAt: isFullyPaid ? now : null,
            },
         }
      );

      if (invoiceUpdate.modifiedCount !== 1) {
         await releaseReservation();
         reservedPaymentId = null;

         res.status(409).json({
            success: false,
            message: "Invoice balance changed. Refresh and try again.",
         });
         return;
      }

      invoiceApplied = true;

      const completedPayment = await Payment.findOneAndUpdate(
         { _id: payment._id, status: "processing" },
         {
            $set: {
               status: "completed",
               verifiedAt: now,
               verifiedBy: new mongoose.Types.ObjectId(String(adminId)),
               paidAt: now,
               receiptNumber: payment.receiptNumber || generateReceiptNumber(),
            },
         },
         { new: true, runValidators: true }
      );

      if (!completedPayment) {
         const rolledBack = await rollbackInvoice();

         if (rolledBack) {
            invoiceApplied = false;
            await releaseReservation();
            reservedPaymentId = null;
         }

         res.status(500).json({
            success: false,
            message: rolledBack
               ? "Payment finalization failed. Invoice restored."
               : "Payment requires admin reconciliation.",
         });
         return;
      }

      paymentFinalized = true;
      reservedPaymentId = null;

      res.status(200).json({
         success: true,
         message: "Offline payment verified successfully.",
         data: {
            payment: completedPayment,
            invoice: {
               _id: invoice._id,
               invoiceNumber: invoice.invoiceNumber,
               amountPaid: nextPaid,
               balanceDue: storedBalance,
               status: nextStatus,
               paidAt: isFullyPaid ? now : null,
            },
         },
      });
   } catch (error) {
      if (reservedPaymentId && !paymentFinalized) {
         try {
            if (invoiceApplied) {
               const rolledBack = await rollbackInvoice();

               if (rolledBack) {
                  invoiceApplied = false;
                  await releaseReservation();
                  reservedPaymentId = null;
               }
            } else {
               await releaseReservation();
               reservedPaymentId = null;
            }
         } catch (recoveryError) {
            req.log?.error(
               { err: recoveryError, paymentId },
               "Offline payment recovery failed"
            );
         }
      }

      req.log?.error({ err: error }, "Verify offline payment error");

      if (!res.headersSent) {
         res.status(500).json({
            success: false,
            message: "Unable to verify offline payment. Check its status before retrying.",
         });
      }
   }
}
