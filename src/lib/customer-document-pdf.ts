import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { CustomerDocument } from "@/api/documents";
import { DOCUMENT_ACCOUNT } from "@/api/documents";
import { orderTotal } from "@/mocks/data";

const date = (value: string) => new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

export function customerDocumentBlob(document: CustomerDocument): Blob {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const { order } = document;
  pdf.setFillColor(52, 58, 64);
  pdf.rect(0, 0, 210, 30, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text("CARIBBEAN EXPRESS FREIGHT", 14, 13);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.text("Powered by ShipMajor", 14, 21);
  pdf.setFontSize(15);
  pdf.setFont("helvetica", "bold");
  pdf.text(document.type.toUpperCase(), 196, 17, { align: "right" });

  pdf.setTextColor(33, 37, 41);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.text(`BOL: ${order.bol}`, 14, 40);
  pdf.text(`Document date: ${date(document.issued)}`, 14, 47);
  pdf.text(`Customer account: ${DOCUMENT_ACCOUNT}`, 14, 54);
  pdf.text(`Status: ${order.status}`, 196, 40, { align: "right" });
  pdf.text(`Service: ${order.serviceType}`, 196, 47, { align: "right" });
  pdf.text(`Delivery: ${order.deliveryType}`, 196, 54, { align: "right" });

  autoTable(pdf, {
    startY: 62,
    head: [["Shipper", "Consignee", "Destination"]],
    body: [[`${order.shipper}\n${order.city}, ${order.state}\n${order.shipperPhone}`, `${order.consignee}\n${order.consigneePhone}`, `${order.port}\n${order.agent ?? "Agent not assigned"}\n${order.container ?? "Container not assigned"}`]],
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [23, 162, 184] },
  });

  autoTable(pdf, {
    startY: (pdf as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7,
    head: [["Quantity", "Commodity", "Weight (lb)", "Cubic feet"]],
    body: order.items.map((item) => [item.qty, item.commodity, item.weight, item.cubicFeet]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [52, 58, 64] },
  });

  let y = (pdf as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  if (document.type === "Bill of Lading") {
    pdf.setFont("helvetica", "bold");
    pdf.text(`Freight total: $${orderTotal(order).toFixed(2)}`, 196, y, { align: "right" });
    y += 8;
  }
  pdf.setDrawColor(200, 200, 200);
  pdf.line(14, y, 196, y);
  y += 8;
  pdf.setFont("helvetica", "bold");
  pdf.text("CUSTOMER ACKNOWLEDGEMENT", 14, y);
  y += 8;
  pdf.setFont("helvetica", "normal");
  if (document.signed) {
    if (document.signatureDataUrl) {
      try { pdf.addImage(document.signatureDataUrl, "PNG", 14, y, 55, 22); } catch { /* typed name remains below */ }
    }
    pdf.text(`Signed by: ${document.signedBy}`, 14, y + 28);
    pdf.text(`Signed at: ${new Date(document.signedAt).toLocaleString("en-US")}`, 14, y + 35);
  } else {
    pdf.text("Not signed", 14, y + 8);
    pdf.line(14, y + 28, 90, y + 28);
    pdf.setFontSize(8);
    pdf.text("Customer signature", 14, y + 33);
  }
  pdf.setFontSize(8);
  pdf.setTextColor(108, 117, 125);
  pdf.text("Prototype document generated from demonstration data. No physical signature has been witnessed.", 14, 285);
  return pdf.output("blob");
}

export function customerDocumentFilename(document: CustomerDocument) {
  return `${document.bol}-${document.type.toLowerCase().replaceAll(" ", "-")}.pdf`;
}
