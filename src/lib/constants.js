export const REP_LIST = ["Umair", "Laraib", "Naba Majeed"];

export const STATES = ["NJ", "NY", "GA", "NV", "CA", "FL", "TX", "PA", "MD", "VA", "NC", "OH", "MI", "IL"];

export const LINE_OF_BUSINESS = ["Medicare", "Medicaid", "Commercial"];

export const CHANNELS = [
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "phone", label: "Phone" },
  { value: "portal_message", label: "Portal message" },
];

export const REQUEST_STATUSES = [
  { value: "request_sent", label: "Request sent" },
  { value: "pending", label: "Pending" },
  { value: "no_response", label: "No response" },
  { value: "received", label: "Received" },
];

export const PENDING_REASONS = [
  "Missing documentation",
  "Payer requested a correction",
  "Awaiting Medicaid approval",
  "Awaiting Medicare approval",
  "CAQH attestation expired",
  "Credentialing committee review",
  "Payer verification call needed",
  "Other",
];

export const MEDICARE_FIRST_OPTIONS = [
  { value: "no", label: "No" },
  { value: "medicare", label: "Medicare" },
  { value: "medicaid", label: "Medicaid" },
  { value: "both", label: "Both" },
];

export const ATTACHMENT_TYPES = [
  { value: "contract", label: "Contract" },
  { value: "welcome_letter", label: "Welcome letter" },
  { value: "fee_schedule", label: "Fee schedule" },
  { value: "provider_id_letter", label: "Provider ID letter" },
  { value: "effective_date_letter", label: "Effective date letter" },
  { value: "screenshot", label: "Screenshot" },
  { value: "other", label: "Other" },
];

export const FOLLOWUP_METHODS = [
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
  { value: "portal", label: "Portal" },
  { value: "fax", label: "Fax" },
  { value: "in_person", label: "In person" },
];

export const CHECKLIST_TEMPLATE = [
  { label: "Government-issued photo ID", category: "Identity", scope: "all" },
  { label: "State medical licence", category: "Licence", scope: "all", expiry: true },
  { label: "DEA certificate", category: "DEA", scope: "all", expiry: true },
  { label: "Malpractice insurance (COI)", category: "Malpractice", scope: "all", expiry: true },
  { label: "W-9", category: "Tax", scope: "all" },
  { label: "Voided check or bank letter", category: "Banking", scope: "all" },
  { label: "Curriculum vitae", category: "CV", scope: "all" },
  { label: "Board certification", category: "Board", scope: "commercial" },
  { label: "Education / diploma", category: "Education", scope: "all" },
  { label: "Work history", category: "Work history", scope: "all" },
  { label: "State-specific enrolment form", category: "State form", scope: "medicaid" },
  { label: "CAQH attestation summary", category: "Payer specific", scope: "all" },
];

export const PORTAL_TEMPLATE = [
  { portal: "CAQH ProView", scope: "all" },
  { portal: "Availity", scope: "commercial" },
  { portal: "PECOS", scope: "medicare" },
  { portal: "State Medicaid portal", scope: "medicaid" },
];

export const REQUEST_MESSAGE_TEMPLATE = (providerName, items, repName) =>
  `Hi ${providerName || "there"},\n\nTo move your credentialing forward we still need:\n${(items || [])
    .map((item) => `• ${item}`)
    .join("\n")}\n\nPlease upload them to your LinxMD intake link, or reply here with the documents attached.\n\nThank you,\n${repName || "Credentialing team"}`;

export const BILLING_RATE = 75;

export const DOC_CATEGORY_COLORS = {
  Identity: "#2563EB",
  Licence: "#7C3AED",
  DEA: "#D97706",
  Malpractice: "#DC2626",
  Tax: "#059669",
  Banking: "#0891B2",
  CV: "#6B7280",
  Board: "#9333EA",
  Education: "#64748B",
  "Work history": "#94A3B8",
  "State form": "#4F46E5",
  "Payer specific": "#EA580C",
};