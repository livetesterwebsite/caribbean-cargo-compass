import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PORTAL_CUSTOMER, type Invoice } from "@/api/invoices";
import type { Payment } from "@/api/payments";

export function customerFinancePdf(record: Invoice | Payment): Blob {
  const pdf = new jsPDF();
  const invoice = "lines" in record;
  pdf.setFontSize(18);
  pdf.text("Caribbean Express Freight", 14, 20);
  pdf.setFontSize(12);
  pdf.text(`${invoice ? "INVOICE" : "PAYMENT RECEIPT"} ${record.id}`, 14, 32);
  pdf.setFontSize(10);
  pdf.text(`Account: ${PORTAL_CUSTOMER.account} | ${PORTAL_CUSTOMER.name}`, 14, 42);
  pdf.text(`BOL: ${record.bol}`, 14, 50);
  if (invoice) {
    pdf.text(`Issued: ${record.issued} | Due: ${record.due} | Status: ${record.status}`, 14, 58);
    autoTable(pdf, { startY: 66, head: [["Description", "Amount (USD)"]], body: [...record.lines.map((line) => [line.label, line.amount.toFixed(2)]), ["Tax (exports, 0%)", "0.00"], ["Total", record.total.toFixed(2)], ["Paid", record.paid.toFixed(2)], ["Balance due", record.balance.toFixed(2)]] });
  } else {
    autoTable(pdf, { startY: 60, head: [["Payment details", "Value"]], body: [["Date", record.date], ["Amount (USD)", record.amount.toFixed(2)], ["Method", record.type], ["Destination", record.port], ["Recorded by", record.user]] });
  }
  pdf.setFontSize(9);
  pdf.text("ShipMajor prototype - demo data only. No real payment has been processed.", 14, 282);
  return pdf.output("blob");
}