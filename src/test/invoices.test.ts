import { describe, it, expect } from "vitest";
import { aging, invoiceStatus, type Invoice } from "@/api/invoices";

describe("invoice rules", () => {
  it("fully paid is Paid even when late", () => expect(invoiceStatus({ status: "Shipped", paid: 100 }, 100, 40)).toBe("Paid"));
  it("unpaid past due is Overdue", () => expect(invoiceStatus({ status: "Shipped", paid: 20 }, 100, 1)).toBe("Overdue"));
  it("partly paid within terms is Partial", () => expect(invoiceStatus({ status: "Shipped", paid: 20 }, 100, 0)).toBe("Partial"));
  it("pending pickup is Draft", () => expect(invoiceStatus({ status: "Pending", paid: 0 }, 100, 50)).toBe("Draft"));
  it("aging buckets balances by days past due", () => {
    const mk = (balance: number, daysPastDue: number) => ({ balance, daysPastDue, status: "Sent" } as Invoice);
    expect(aging([mk(10, 0), mk(20, 30), mk(30, 31), mk(40, 61)])).toEqual({ current: 10, d30: 20, d60: 30, d90: 40 });
  });
});
