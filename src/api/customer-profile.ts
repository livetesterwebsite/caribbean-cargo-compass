import { z } from "zod";
import { delay } from "./_client";
import { PORTAL_CUSTOMER } from "./invoices";
import { pickupAddresses } from "./customer-pickups";

const phone = z.string().trim().refine(v => v.replace(/\D/g, "").length >= 7, "Enter a valid phone number.");
export const profileSchema = z.object({
  phone,
  altPhone: z.union([z.literal(""), phone]),
  addresses: z.array(z.object({
    address: z.string().trim().min(2, "Street address is required."),
    city: z.string().trim().min(2, "City is required."),
    state: z.string().trim().regex(/^[A-Za-z]{2}$/, "Use a two-letter state code."),
    zip: z.string().regex(/^\d{5}$/, "Enter a 5-digit ZIP code."),
  })).min(1, "Keep at least one address.")
    .refine(list => new Set(list.map(a => a.address.toLowerCase())).size === list.length, "Each street address can only be saved once."),
  notify: z.object({ whatsapp: z.boolean(), sms: z.boolean(), email: z.boolean() }),
});
export type ProfileInput = z.infer<typeof profileSchema>;

let altPhone = "";
let notify = { whatsapp: true, sms: false, email: true };

export const getMyProfile = () => delay<ProfileInput>({ phone: PORTAL_CUSTOMER.phone, altPhone, addresses: pickupAddresses, notify });

/** The first address is the default one; the pickup form reads the same list. */
export async function updateMyProfile(input: ProfileInput) {
  const data = profileSchema.parse(input);
  const addresses = data.addresses.map(a => ({ ...a, state: a.state.toUpperCase() }));
  const main = addresses[0]!;
  pickupAddresses.splice(0, pickupAddresses.length, ...addresses);
  PORTAL_CUSTOMER.phone = data.phone;
  PORTAL_CUSTOMER.address = `${main.address}, ${main.city}, ${main.state} ${main.zip}`;
  altPhone = data.altPhone;
  notify = data.notify;
  return getMyProfile();
}
