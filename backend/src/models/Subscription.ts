
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";

export type SubscriptionPlanType = "monthly" | "quarterly" | "yearly";

export type SubscriptionStatus =
   | "trial"
   | "active"
   | "past_due"
   | "paused"
   | "cancelled"
   | "expired";

export interface ISubscription {
   subscriptionNumber: string;

   client: Types.ObjectId;
   plan: Types.ObjectId;

   planName: string;
   description?: string;

   billingCycle: SubscriptionPlanType;

   amount: number;
   currency: string;

   status: SubscriptionStatus;

   startDate: Date;
   currentPeriodStart: Date;
   currentPeriodEnd: Date;
   nextBillingDate?: Date | null;

   trialStartDate?: Date | null;
   trialEndDate?: Date | null;

   autoRenew: boolean;
   cancelledAt?: Date | null;
   cancellationReason?: string;

   lastPayment?: Types.ObjectId | null;

   paymentMethod?: "razorpay" | "cash" | "bank_transfer" | null;

   notes?: string;

   createdBy: Types.ObjectId;

   createdAt: Date;
   updatedAt: Date;
}

type SubscriptionModel = Model<ISubscription>;

const subscriptionSchema = new Schema<
   ISubscription,
   SubscriptionModel
>(
   {
      subscriptionNumber: {
         type: String,
         required: true,
         unique: true,
         trim: true,
         maxlength: 60,
      },

      client: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
      },

      plan: {
         type: Schema.Types.ObjectId,
         ref: "Package",
         required: true,
         index: true,
      },

      planName: {
         type: String,
         required: true,
         trim: true,
         maxlength: 150,
      },

      description: {
         type: String,
         trim: true,
         maxlength: 1000,
      },

      billingCycle: {
         type: String,
         enum: ["monthly", "quarterly", "yearly"],
         required: true,
      },

      amount: {
         type: Number,
         required: true,
         min: 0,
      },

      currency: {
         type: String,
         default: "INR",
         uppercase: true,
         trim: true,
         maxlength: 3,
      },

      status: {
         type: String,
         enum: [
            "trial",
            "active",
            "past_due",
            "paused",
            "cancelled",
            "expired",
         ],
         default: "trial",
         index: true,
      },

      startDate: {
         type: Date,
         required: true,
      },

      currentPeriodStart: {
         type: Date,
         required: true,
      },

      currentPeriodEnd: {
         type: Date,
         required: true,
         index: true,
      },

      nextBillingDate: {
         type: Date,
         default: null,
         index: true,
      },

      trialStartDate: {
         type: Date,
         default: null,
      },

      trialEndDate: {
         type: Date,
         default: null,
      },

      autoRenew: {
         type: Boolean,
         default: true,
      },

      cancelledAt: {
         type: Date,
         default: null,
      },

      cancellationReason: {
         type: String,
         trim: true,
         maxlength: 1000,
      },

      lastPayment: {
         type: Schema.Types.ObjectId,
         ref: "Payment",
         default: null,
      },

      paymentMethod: {
         type: String,
         enum: ["razorpay", "cash", "bank_transfer", null],
         default: null,
      },

      notes: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      createdBy: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
      },
   },
   {
      timestamps: true,
      versionKey: "__v",
      strict: true,
   }
);

// ==========================================
// INDEXES
// ==========================================

subscriptionSchema.index({
   client: 1,
   createdAt: -1,
});

subscriptionSchema.index({
   status: 1,
   currentPeriodEnd: 1,
});

subscriptionSchema.index({
   autoRenew: 1,
   nextBillingDate: 1,
});

// ==========================================
// MODEL
// ==========================================

const Subscription =
   (models.Subscription as SubscriptionModel) ||
   model<ISubscription>("Subscription", subscriptionSchema);

export default Subscription;
