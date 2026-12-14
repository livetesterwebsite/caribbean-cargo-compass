import { delay } from "./_client";

// Append-only: there is no way to edit or delete an entry.
export interface AuditEntry { id: string; at: string; user: string; action: string; subject: string; detail: string }
const entries: AuditEntry[] = [];
export function audit(action: string, subject: string, detail = "", user = "Staff") {
  entries.unshift({ id: `AUD-${entries.length + 1}`, at: new Date().toISOString(), user, action, subject, detail });
}
export const getAudit = () => delay(entries);
