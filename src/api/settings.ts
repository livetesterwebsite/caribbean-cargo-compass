import { delay } from "./_client";
import { audit } from "./audit";
import { courierSettings } from "./courier";

// Sample values: the client enters their own details.
export const companySettings = { name: "ShipMajor Demo Company", phone: "", email: "", address: "", invoiceFooter: "Thank you for shipping with us.", warehouseAddress: courierSettings.warehouseAddress };
export type CompanySettings = typeof companySettings;
export const getSettings = () => delay({ ...companySettings });

export function updateSettings(patch: Partial<CompanySettings>, user = "Staff") {
  const next = { ...companySettings, ...patch };
  if (next.name.trim().length < 2) throw new Error("Enter the company name.");
  if (next.email && !/^\S+@\S+\.\S+$/.test(next.email.trim())) throw new Error("Enter a valid email address.");
  if (next.phone && next.phone.replace(/\D/g, "").length < 7) throw new Error("Enter a valid phone number.");
  if (next.invoiceFooter.length > 300) throw new Error("The invoice footer can be at most 300 characters.");
  const changed = (Object.keys(patch) as (keyof CompanySettings)[]).filter(k => patch[k] !== companySettings[k]);
  Object.assign(companySettings, Object.fromEntries(Object.entries(next).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])));
  courierSettings.warehouseAddress = companySettings.warehouseAddress;
  if (changed.length) audit("Settings changed", "Company settings", changed.join(", "), user);
  return delay({ ...companySettings });
}
