
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";

// ==========================================
// PAYMENT TYPES
// ==========================================

export type PaymentMethod =
   | "phonepe"
   | "razorpay"
   | "cash"
   | "bank_transfer";

export type PaymentStatus =
   | "pending"
   | "processing"
   | "completed"
   | "failed"
   | "refunded";

export type PaymentGateway =
   | "phonepe"
   | "razorpay"
   | "manual";

export interface IPayment {
   paymentNumber: string;

   client: Types.ObjectId;
   invoice: Types.ObjectId;
   project?: Types.ObjectId | null;

   amount: number;
   currency: string;

   method: PaymentMethod;
   gateway: PaymentGateway;
   status: PaymentStatus;

   razorpayOrderId?: string;
   razorpayPaymentId?: string;
   razorpaySignature?: string;

   phonepeOrderId?: string;
   phonepeMerchantOrderId?: string;
   phonepeTransactionId?: string;

   transactionReference?: string;
   receiptNumber?: string;

   paidAt?: Date | null;
   verifiedAt?: Date | null;
   verifiedBy?: Types.ObjectId | null;

   failureReason?: string;

   refundAmount?: number;
   refundedAt?: Date | null;

   notes?: string;

   createdAt: Date;
   updatedAt: Date;
}

type PaymentModel = Model<IPayment>;

const MAX_AMOUNT = 100000000;

// ==========================================
// PAYMENT SCHEMA
// ==========================================

const paymentSchema = new Schema<IPayment, PaymentModel>(
   {
      paymentNumber: {
         type: String,
         required: true,
         unique: true,
         immutable: true,
         trim: true,
         maxlength: 60,
      },

      client: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
      },

      invoice: {
         type: Schema.Types.ObjectId,
         ref: "Invoice",
         required: true,
         index: true,
      },

      project: {
         type: Schema.Types.ObjectId,
         ref: "Project",
         default: null,
         index: true,
      },

      amount: {
         type: Number,
         required: true,
         min: 0.01,
         max: MAX_AMOUNT,
         validate: {
            validator: (value: number) =>
               Number.isFinite(value) &&
               value > 0 &&
               value <= MAX_AMOUNT,
            message: "Payment amount must be valid.",
         },
      },

      currency: {
         type: String,
         default: "INR",
         uppercase: true,
         trim: true,
         minlength: 3,
         maxlength: 3,
         match: /^[A-Z]{3}$/,
      },

      method: {
         type: String,
         enum: [
            "phonepe",
            "razorpay",
            "cash",
            "bank_transfer",
         ],
         required: true,
         index: true,
      },

      gateway: {
         type: String,
         enum: [
            "phonepe",
            "razorpay",
            "manual",
         ],
         required: true,
         index: true,
      },

      status: {
         type: String,
         enum: [
            "pending",
            "processing",
            "completed",
            "failed",
            "refunded",
         ],
         default: "pending",
         required: true,
         index: true,
      },

      // ======================================
      // RAZORPAY
      // ======================================

      razorpayOrderId: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      razorpayPaymentId: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      razorpaySignature: {
         type: String,
         select: false,
      },

      // ======================================
      // PHONEPE
      // ======================================

      phonepeOrderId: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      phonepeMerchantOrderId: {
         type: String,
         trim: true,
         maxlength: 63,
      },

      phonepeTransactionId: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      // ======================================
      // TRANSACTION DETAILS
      // ======================================

      transactionReference: {
         type: String,
         trim: true,
         maxlength: 150,
      },

      receiptNumber: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      // ======================================
      // VERIFICATION
      // ======================================

      paidAt: {
         type: Date,
         default: null,
      },

      verifiedAt: {
         type: Date,
         default: null,
      },

      verifiedBy: {
         type: Schema.Types.ObjectId,
         ref: "User",
         default: null,
      },

      // ======================================
      // FAILURE DETAILS
      // ======================================

      failureReason: {
         type: String,
         trim: true,
         maxlength: 1000,
      },

      // ======================================
      // REFUND DETAILS
      // ======================================

      refundAmount: {
         type: Number,
         default: 0,
         min: 0,
         max: MAX_AMOUNT,
         validate: {
            validator: (value: number) =>
               Number.isFinite(value) &&
               value >= 0 &&
               value <= MAX_AMOUNT,
            message: "Invalid refund amount.",
         },
      },

      refundedAt: {
         type: Date,
         default: null,
      },

      // ======================================
      // NOTES
      // ======================================

      notes: {
         type: String,
         trim: true,
         maxlength: 2000,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
   }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

paymentSchema.index({
   client: 1,
   createdAt: -1,
});

paymentSchema.index({
   invoice: 1,
   createdAt: -1,
});

paymentSchema.index({
   status: 1,
   createdAt: -1,
});

paymentSchema.index({
   gateway: 1,
   status: 1,
   createdAt: -1,
});

// Razorpay indexes
paymentSchema.index(
   { razorpayOrderId: 1 },
   { sparse: true }
);

paymentSchema.index(
   { razorpayPaymentId: 1 },
   { sparse: true }
);

// PhonePe indexes
paymentSchema.index(
   { phonepeOrderId: 1 },
   { sparse: true }
);

paymentSchema.index(
   { phonepeMerchantOrderId: 1 },
   { sparse: true }
);

paymentSchema.index(
   { phonepeTransactionId: 1 },
   { sparse: true }
);

// ==========================================
// MODEL EXPORT
// ==========================================

const Payment =
   (models.Payment as PaymentModel) ||
   model<IPayment>("Payment", paymentSchema);

export default Payment;
