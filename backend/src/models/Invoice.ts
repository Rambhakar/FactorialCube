
import {
   Schema,
   model,
   models,
   type Model,
   type Types,
} from "mongoose";

// ==========================================
// INVOICE TYPES
// ==========================================

export type InvoiceStatus =
   | "draft"
   | "sent"
   | "partially_paid"
   | "paid"
   | "overdue"
   | "cancelled";

export interface IInvoiceItem {
   description: string;
   quantity: number;
   unitPrice: number;
   taxRate: number;
   amount: number;
}

export interface IInvoice {
   invoiceNumber: string;

   client: Types.ObjectId;
   project?: Types.ObjectId | null;
   createdBy: Types.ObjectId;

   items: IInvoiceItem[];

   subtotal: number;
   discount: number;
   taxAmount: number;
   total: number;

   amountPaid: number;
   balanceDue: number;

   currency: string;
   status: InvoiceStatus;

   gstEnabled: boolean;
   gstin?: string;
   placeOfSupply?: string;

   issueDate: Date;
   dueDate: Date;

   notes?: string;
   terms?: string;

   paidAt?: Date | null;

   createdAt: Date;
   updatedAt: Date;
}

type InvoiceModel = Model<IInvoice>;

// ==========================================
// REUSABLE VALIDATION
// ==========================================

const MAX_AMOUNT = 100000000;

const validMoney = (value: number): boolean =>
   Number.isFinite(value) &&
   value >= 0 &&
   value <= MAX_AMOUNT;

const moneyValidator = {
   validator: validMoney,
   message: "Amount must be a valid non-negative number.",
};

// ==========================================
// INVOICE ITEM SCHEMA
// ==========================================

const invoiceItemSchema = new Schema<IInvoiceItem>(
   {
      description: {
         type: String,
         required: true,
         trim: true,
         maxlength: 500,
      },

      quantity: {
         type: Number,
         required: true,
         min: 0.01,
         max: 1000000,
         validate: {
            validator: (value: number) =>
               Number.isFinite(value) && value > 0,
            message: "Quantity must be a valid positive number.",
         },
      },

      unitPrice: {
         type: Number,
         required: true,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },

      taxRate: {
         type: Number,
         required: true,
         min: 0,
         max: 100,
         default: 0,
         validate: {
            validator: (value: number) =>
               Number.isFinite(value) &&
               value >= 0 &&
               value <= 100,
            message: "Tax rate must be between 0 and 100.",
         },
      },

      amount: {
         type: Number,
         required: true,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },
   },
   {
      _id: false,
   }
);

// ==========================================
// INVOICE SCHEMA
// ==========================================

const invoiceSchema = new Schema<IInvoice, InvoiceModel>(
   {
      invoiceNumber: {
         type: String,
         required: true,
         unique: true,
         immutable: true,
         trim: true,
         maxlength: 50,
      },

      client: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
         index: true,
      },

      project: {
         type: Schema.Types.ObjectId,
         ref: "Project",
         default: null,
         index: true,
      },

      createdBy: {
         type: Schema.Types.ObjectId,
         ref: "User",
         required: true,
      },

      items: {
         type: [invoiceItemSchema],
         required: true,
         validate: {
            validator: (items: IInvoiceItem[]) =>
               Array.isArray(items) && items.length > 0,
            message: "Invoice must contain at least one item.",
         },
      },

      subtotal: {
         type: Number,
         required: true,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },

      discount: {
         type: Number,
         default: 0,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },

      taxAmount: {
         type: Number,
         default: 0,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },

      total: {
         type: Number,
         required: true,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },

      amountPaid: {
         type: Number,
         default: 0,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
      },

      balanceDue: {
         type: Number,
         required: true,
         min: 0,
         max: MAX_AMOUNT,
         validate: moneyValidator,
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

      status: {
         type: String,
         enum: [
            "draft",
            "sent",
            "partially_paid",
            "paid",
            "overdue",
            "cancelled",
         ],
         default: "draft",
         index: true,
      },

      gstEnabled: {
         type: Boolean,
         default: false,
      },

      gstin: {
         type: String,
         trim: true,
         uppercase: true,
         maxlength: 15,
         validate: {
            validator: (value?: string) =>
               !value ||
               /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
                  value
               ),
            message: "Invalid GSTIN format.",
         },
      },

      placeOfSupply: {
         type: String,
         trim: true,
         maxlength: 100,
      },

      issueDate: {
         type: Date,
         required: true,
         default: Date.now,
      },

      dueDate: {
         type: Date,
         required: true,
         validate: {
            validator: function (this: any , value: Date) {
               if (!value || !this.issueDate) return true;

               return value >= this.issueDate;
            },
            message: "Due date cannot be earlier than issue date.",
         },
      },

      notes: {
         type: String,
         trim: true,
         maxlength: 2000,
      },

      terms: {
         type: String,
         trim: true,
         maxlength: 3000,
      },

      paidAt: {
         type: Date,
         default: null,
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

invoiceSchema.index({
   client: 1,
   createdAt: -1,
});

invoiceSchema.index({
   status: 1,
   dueDate: 1,
});

invoiceSchema.index({
   project: 1,
});

invoiceSchema.index({
   client: 1,
   status: 1,
});

// ==========================================
// EXPORT MODEL
// ==========================================

const Invoice =
   (models.Invoice as InvoiceModel) ||
   model<IInvoice>("Invoice", invoiceSchema);

export default Invoice;
