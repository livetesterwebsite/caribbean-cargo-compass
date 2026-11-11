import { delay } from "./_client";
import { companies, activity, calendarEvents } from "@/mocks/data";
export type StatusLevel = "operational" | "degraded" | "outage";
let systemStatus = { level: "degraded" as StatusLevel, message: "Scheduled maintenance Sunday 2:00–4:00 AM EST. WhatsApp alerts may be delayed." };
export const getSystemStatus = () => delay(systemStatus, 150);
export const updateSystemStatus = (s: typeof systemStatus) => { systemStatus = s; return delay(systemStatus); };
export const getCompanies = () => delay(companies);
export const getActivity = () => delay(activity);
export const getCalendarEvents = () => delay(calendarEvents);
