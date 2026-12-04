export const sheetKey = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const providerKey = (value) => sheetKey(String(value || "").replace(/^dr\.?\s+/i, "").replace(/,.*$/, "").replace(/\s+(MD|DO|FNP|NP|PA-C|PMHNP|PMHNP-BC|DNP|LCSW|LPC|PhD|PsyD)$/i, ""));
export const sheetText = (value) => String(value ?? "").trim();
export const GRID_SCHEMA = {
  type: "object", required: ["rows"], properties: {
    rows: { type: "array", minItems: 1, maxItems: 500, items: {
      type: "object", required: ["payer", "provider_name", "status"],
      properties: Object.fromEntries(["payer", "provider_name", "status", "submission_date", "turnaround_time", "remarks", "followup_date_remarks", "state", "next_followup_date"].map((key) => [key, { type: "string" }])),
    } },
  },
};
export function sheetStatus(value) {
  const text = sheetText(value).toLowerCase().replace(/[_-]/g, " ");
  if (!text || /not started|to do|^new$/.test(text)) return "not_started";
  if (/panel closed|^closed$|out of network|^oon$/.test(text)) return "panel_closed";
  if (/out of state|outside (the )?state|not in state/.test(text)) return "out_of_state";
  if (/suspend|on hold/.test(text)) return "suspended";
  if (/denied|declined|reject/.test(text)) return "denied";
  if (/withdraw/.test(text)) return "withdrawn";
  if (/^inn$|approved|in network|complete/.test(text) && !/incomplete|not approved/.test(text)) return "approved";
  if (/pending|requested|awaiting|waiting/.test(text)) return "pending";
  if (/in process|processing|under review/.test(text)) return "in_process";
  if (/submitted/.test(text)) return "submitted";
  return "pending";
}
export function sheetDate(value) {
  const text = sheetText(value);
  if (!text) return "";
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const us = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\b|:)/);
  const date = iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : us ? `${us[3].length === 2 ? `20${us[3]}` : us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}` : "";
  return date && !Number.isNaN(Date.parse(date)) ? date : "";
}
export function sheetEvents(text) {
  const value = sheetText(text);
  if (!value) return [];
  const matches = [...value.matchAll(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s*:/g)];
  if (!matches.length) return [{ date: "", summary: value }];
  const entries = matches.map((match, index) => ({date: sheetDate(match[0]), summary: value.slice(match.index + match[0].length, matches[index + 1]?.index ?? value.length).trim()}));
  if (matches[0].index > 0) entries.unshift({ date: "", summary: value.slice(0, matches[0].index).trim() });
  return entries.filter((entry) => entry.summary);
}
export const sheetLine = (payer) => /medicaid/i.test(payer) ? "Medicaid" : /medicare/i.test(payer) ? "Medicare" : "Commercial";