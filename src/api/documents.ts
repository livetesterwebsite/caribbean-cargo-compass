import { delay } from "./_client";
import { isMine, PORTAL_CUSTOMER } from "./invoices";
import { orders, type Order, type OrderStatus } from "@/mocks/data";

export const DOCUMENT_TYPES = ["Bill of Lading", "Warehouse Receipt", "Arrival Notice", "Delivery Receipt"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export interface SignatureRecord {
  signedBy: string;
  signedAt: string;
  signatureDataUrl?: string;
}

export interface CustomerDocument extends SignatureRecord {
  id: string;
  orderId: string;
  bol: string;
  type: DocumentType;
  issued: string;
  signed: boolean;
  order: Order;
}

const signatures = new Map<string, SignatureRecord>();
const typeId = (type: DocumentType) => type.toLowerCase().replaceAll(" ", "-");
const reached = (status: OrderStatus, step: OrderStatus) => {
  const flow: OrderStatus[] = ["Pending", "Picked Up", "In Warehouse", "In Container", "Shipped", "Arrived", "Delivered"];
  return flow.indexOf(status) >= flow.indexOf(step);
};

export function documentTypesForStatus(status: OrderStatus): DocumentType[] {
  if (status === "Cancelled") return ["Bill of Lading"];
  return DOCUMENT_TYPES.filter((type) => {
    if (type === "Bill of Lading") return true;
    if (type === "Warehouse Receipt") return reached(status, "In Warehouse");
    if (type === "Arrival Notice") return reached(status, "Arrived");
    return status === "Delivered";
  });
}

export function documentsForOrder(order: Order): CustomerDocument[] {
  return documentTypesForStatus(order.status).map((type) => {
    const id = `${order.bol}-${typeId(type)}`;
    const signature = signatures.get(id);
    return {
      id,
      orderId: order.id,
      bol: order.bol,
      type,
      issued: type === "Bill of Lading" ? order.bookDate : order.shipDate ?? order.bookDate,
      signed: !!signature,
      signedBy: signature?.signedBy ?? "",
      signedAt: signature?.signedAt ?? "",
      signatureDataUrl: signature?.signatureDataUrl,
      order,
    };
  });
}

export const getMyDocuments = () => delay(orders.filter(isMine).flatMap(documentsForOrder));

export function validSignatureInput(input: { signedBy: string; agreed: boolean }) {
  return input.signedBy.trim().length >= 3 && input.agreed;
}

export async function signDocument(documentId: string, input: { signedBy: string; agreed: boolean; signatureDataUrl?: string }) {
  if (!validSignatureInput(input)) throw new Error("Enter your full name and accept the signature declaration.");
  const document = orders.filter(isMine).flatMap(documentsForOrder).find((item) => item.id === documentId);
  if (!document) throw new Error("This document is not available for your account.");
  const signature: SignatureRecord = {
    signedBy: input.signedBy.trim(),
    signedAt: new Date().toISOString(),
    ...(input.signatureDataUrl ? { signatureDataUrl: input.signatureDataUrl } : {}),
  };
  signatures.set(documentId, signature);
  return delay({ ...document, ...signature, signed: true });
}

export const DOCUMENT_ACCOUNT = PORTAL_CUSTOMER.account;
