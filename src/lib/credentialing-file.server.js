import { xlsxGrids } from "@/lib/xlsx-grid.server";
import { GRID_SCHEMA, sheetKey, sheetText } from "@/lib/credentialing-sheet";

const COLUMNS = [
  [["Payer", "Payer Name", "Insurance"], "payer"], [["Provider Name", "Provider"], "provider_name"], [["Status"], "status"],
  [["Submission Date"], "submission_date"], [["Turnaround Time", "TAT"], "turnaround_time"],
  [["Remarks"], "remarks"], [["Follow-up Date & Remarks", "Follow-up Date and Remarks", "Follow-up Remarks", "Follow-up"], "followup_date_remarks"],
];
const columnIndex = (keys, labels) => labels.map((label) => keys.indexOf(sheetKey(label))).find((index) => index >= 0) ?? -1;

function csvGrid(text) {
  const rows = [], row = [];
  let value = "", quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { value += '"'; index++; }
      else quoted = !quoted;
    } else if (!quoted && (char === "," || char === "\n" || char === "\r")) {
      row.push(value); value = "";
      if (char !== ",") {
        rows.push(row.splice(0));
        if (char === "\r" && text[index + 1] === "\n") index++;
      }
    } else value += char;
  }
  if (quoted) throw new Error("The CSV contains an unclosed quoted cell.");
  row.push(value); rows.push(row);
  return { rows: rows.filter((cells) => cells.some((cell) => cell.trim())), date1904: false };
}

export function mapCredentialingGrids(grids) {
  const result = [];
  for (const { rows, date1904 } of grids) {
    const header = rows.findIndex((row, index) => index < 20 && COLUMNS.every(([labels]) => columnIndex(row.map(sheetKey), labels) >= 0));
    if (header < 0) continue;
    const keys = rows[header].map(sheetKey);
    const columns = COLUMNS.map(([labels, key]) => [key, columnIndex(keys, labels)]);
    for (const cells of rows.slice(header + 1)) {
      if (!cells.some((cell) => sheetText(cell))) continue;
      const row = Object.fromEntries(columns.map(([key, index]) => [key, sheetText(cells[index])]));
      if (sheetKey(row.payer) === "payer" && /^provider(name)?$/.test(sheetKey(row.provider_name))) continue;
      if (/^\d+(?:\.\d+)?$/.test(row.submission_date)) {
        const serial = Number(row.submission_date);
        if (serial > 0 && serial < 200000) row.submission_date = new Date(Date.UTC(date1904 ? 1904 : 1899, date1904 ? 0 : 11, date1904 ? 1 : 30) + Math.floor(serial) * 86400000).toISOString().slice(0, 10);
      }
      for (const key of ["state", "next_followup_date"]) {
        const index = keys.indexOf(sheetKey(key));
        if (index >= 0) row[key] = sheetText(cells[index]);
      }
      result.push(row);
    }
  }
  if (!result.length) throw new Error("No payer rows were found beneath the seven template headers. No records were changed.");
  if (result.length > 500) throw new Error("Upload at most 500 payer rows at a time.");
  return result;
}

export async function readCredentialingRows(client, fileUri) {
  const bytes = await readWorkbookBytes(client, fileUri);
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return mapCredentialingGrids(xlsxGrids(bytes.buffer));
  return readOtherCredentialingRows(client, fileUri, bytes);
}

export async function readWorkbookBytes(client, fileUri) {
  const privateFile = fileUri.startsWith("mp/private/");
  let url = fileUri;
  if (privateFile) ({ signed_url: url } = await client.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri }));
  else if (!/^https:\/\/(media\.base44\.com|static\.wixstatic\.com)\//.test(fileUri)) throw new Error("Upload the workbook using the grid file field first.");
  const response = await fetch(url);
  if (!response.ok) throw new Error("The uploaded file could not be opened. Upload it again.");
  const reader = response.body.getReader(), chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 5 * 1024 * 1024) { await reader.cancel(); throw new Error("Upload a workbook smaller than 5 MB."); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

async function readOtherCredentialingRows(client, fileUri, bytes) {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    const extracted = await client.integrations.Core.ExtractDataFromUploadedFile({ file_url: fileUri, json_schema: GRID_SCHEMA });
    if (extracted.status !== "success") throw new Error(extracted.details || "Save the legacy XLS file as XLSX and upload it again.");
    return Array.isArray(extracted.output) ? extracted.output : extracted.output?.rows || [];
  }
  return mapCredentialingGrids([csvGrid(new TextDecoder().decode(bytes).replace(/^\uFEFF/, ""))]);
}