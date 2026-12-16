import { randomUUID } from "node:crypto";

// ==========================================
// TYPES
// ==========================================

export interface InvoiceItemInput {
   description: string;
   quantity: number;
   unitPrice: number;
   taxRate?: number;
}

export interface CalculatedInvoiceItem {
   description: string;
   quantity: number;
   unitPrice: number;
   taxRate: number;
   amount: number;
}

export interface InvoiceTotals {
   items: CalculatedInvoiceItem[];
   subtotal: number;
   taxAmount: number;
   discount: number;
   total: number;
   balanceDue: number;
}

export type InvoiceStatus =
   | "draft"
   | "sent"
   | "partially_paid"
   | "paid"
   | "overdue"
   | "cancelled";

// ==========================================
// CONSTANTS
// ==========================================

const MAX_AMOUNT = 100000000;
const MAX_QUANTITY = 100000;

// ==========================================
// MONEY HELPER
// ==========================================

export function roundMoney(value: number): number {
   if (!Number.isFinite(value)) {
      throw new Error("Invalid monetary value.");
   }

   return Math.round((value + Number.EPSILON) * 100) / 100;
}

// ==========================================
// GENERATE INVOICE NUMBER
// ==========================================

export function generateInvoiceNumber(): string {
   const year = new Date().getFullYear();

   const randomPart = randomUUID()
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase();

   return `FC-${year}-${randomPart}`;
}

// ==========================================
// CALCULATE INVOICE TOTALS
// Preserves the existing controller's calculation:
// round each item's base amount, then calculate tax.
// ==========================================

export function calculateInvoice(
   items: InvoiceItemInput[],
   discount = 0
): InvoiceTotals {
   if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Invoice must contain at least one item.");
   }

   if (items.length > 100) {
      throw new Error("Invoice cannot contain more than 100 items.");
   }

   if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > MAX_AMOUNT
   ) {
      throw new Error("Invalid invoice discount.");
   }

   const calculatedItems = items.map((item) => {
      const description = String(item.description ?? "").trim();
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);
      const taxRate = Number(item.taxRate ?? 0);

      if (description.length < 2 || description.length > 500) {
         throw new Error("Invalid invoice item description.");
      }

      if (
         !Number.isFinite(quantity) ||
         quantity <= 0 ||
         quantity > MAX_QUANTITY
      ) {
         throw new Error("Invalid invoice item quantity.");
      }

      if (
         !Number.isFinite(unitPrice) ||
         unitPrice < 0 ||
         unitPrice > MAX_AMOUNT
      ) {
         throw new Error("Invalid invoice item price.");
      }

      if (
         !Number.isFinite(taxRate) ||
         taxRate < 0 ||
         taxRate > 100
      ) {
         throw new Error("Invalid invoice item tax rate.");
      }

      const rawBaseAmount = quantity * unitPrice;

      if (!Number.isFinite(rawBaseAmount) || rawBaseAmount > MAX_AMOUNT) {
         throw new Error("Invoice item amount exceeds the allowed limit.");
      }

      const baseAmount = roundMoney(rawBaseAmount);
      const taxAmount = roundMoney((baseAmount * taxRate) / 100);

      return {
         description,
         quantity,
         unitPrice,
         taxRate,
         amount: roundMoney(baseAmount + taxAmount),
         baseAmount,
         taxAmount,
      };
   });

   const subtotal = roundMoney(
      calculatedItems.reduce((sum, item) => sum + item.baseAmount, 0)
   );

   const taxAmount = roundMoney(
      calculatedItems.reduce((sum, item) => sum + item.taxAmount, 0)
   );

   const totalBeforeDiscount = roundMoney(subtotal + taxAmount);

   if (discount > totalBeforeDiscount) {
      throw new Error("Discount cannot exceed invoice total.");
   }

   const total = roundMoney(totalBeforeDiscount - discount);

   if (total > MAX_AMOUNT) {
      throw new Error("Invoice total exceeds the allowed limit.");
   }

   return {
      items: calculatedItems.map(
         ({ baseAmount: _baseAmount, taxAmount: _itemTaxAmount, ...item }) => item
      ),
      subtotal,
      taxAmount,
      discount: roundMoney(discount),
      total,
      balanceDue: total,
   };
}

// ==========================================
// CALCULATE PAYMENT ALLOCATION
// ==========================================

export function calculateInvoicePayment(
   currentPaid: number,
   currentBalance: number,
   paymentAmount: number,
   dueDate: Date | string,
   now = new Date()
): {
   amountPaid: number;
   balanceDue: number;
   status: InvoiceStatus;
   paidAt: Date | null;
} {
   if (
      !Number.isFinite(currentPaid) ||
      !Number.isFinite(currentBalance) ||
      !Number.isFinite(paymentAmount) ||
      currentPaid < 0 ||
      currentBalance < 0 ||
      paymentAmount <= 0 ||
      paymentAmount > currentBalance
   ) {
      throw new Error("Invalid invoice payment calculation.");
   }

   const amountPaid = roundMoney(currentPaid + paymentAmount);
   const remainingBalance = roundMoney(currentBalance - paymentAmount);
   const isPaid = remainingBalance <= 0.009;
   const dueDateTime = new Date(dueDate).getTime();

   const isOverdue =
      Number.isFinite(dueDateTime) && dueDateTime < now.getTime();

   return {
      amountPaid,
      balanceDue: isPaid ? 0 : remainingBalance,
      status: isPaid
         ? "paid"
         : isOverdue
            ? "overdue"
            : "partially_paid",
      paidAt: isPaid ? now : null,
   };
}

// ==========================================
// GET INVOICE STATUS
// ==========================================

export function getInvoiceStatus(
   balanceDue: number,
   dueDate: Date | string,
   amountPaid: number,
   now = new Date()
): InvoiceStatus {
   if (
      !Number.isFinite(balanceDue) ||
      !Number.isFinite(amountPaid) ||
      balanceDue < 0 ||
      amountPaid < 0
   ) {
      throw new Error("Invalid invoice balance.");
   }

   if (balanceDue <= 0.009) {
      return "paid";
   }

   const dueDateTime = new Date(dueDate).getTime();
   const isOverdue =
      Number.isFinite(dueDateTime) && dueDateTime < now.getTime();

   if (isOverdue) {
      return "overdue";
   }

   return amountPaid > 0 ? "partially_paid" : "sent";
}
