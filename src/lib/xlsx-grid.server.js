import { workbookXml } from "@/lib/spreadsheet-zip.server";

export const xmlValue = (text = "") => text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, entity) => {
  if (entity[0] === "#") return String.fromCodePoint(entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1)));
  return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[entity.toLowerCase()];
});
const attribute = (tag, key) => xmlValue(tag.match(new RegExp(`\\b${key}=["']([^"']*)["']`))?.[1] || "");
const textRuns = (xml) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((match) => xmlValue(match[1])).join("");

export function xlsxGrids(buffer) {
  const files = workbookXml(buffer);
  const workbook = files.get("xl/workbook.xml") || "";
  const date1904 = /\bdate1904=["'](?:1|true)["']/.test(workbook);
  const strings = [...(files.get("xl/sharedStrings.xml") || "").matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map((match) => textRuns(match[1]));
  const relations = new Map([...(files.get("xl/_rels/workbook.xml.rels") || "").matchAll(/<Relationship\b[^>]*\/?>/g)].map(([tag]) => [attribute(tag, "Id"), attribute(tag, "Target")]));
  const sheets = [...workbook.matchAll(/<sheet\b[^>]*\/?>/g)].map(([tag]) => relations.get(attribute(tag, "r:id"))).filter(Boolean);
  if (!sheets.length || sheets.length > 20) throw new Error("Upload a workbook containing 1 to 20 worksheets.");
  return sheets.map((target) => {
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
    const xml = files.get(path);
    if (!xml) throw new Error("A worksheet could not be read.");
    const rows = [];
    for (const [, body] of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const [, tag, content] of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const letters = attribute(tag, "r").match(/^[A-Z]+/i)?.[0] || "";
        const column = [...letters.toUpperCase()].reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1;
        if (column < 0 || column > 255) continue;
        const type = attribute(tag, "t");
        const value = content?.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] || "";
        row[column] = type === "inlineStr" ? textRuns(content || "") : type === "s" ? strings[Number(value)] ?? "" : xmlValue(value);
      }
      if (row.some((cell) => String(cell).trim())) rows.push(row);
      if (rows.length > 550) throw new Error("Upload at most 500 payer rows per worksheet.");
    }
    return { rows, date1904 };
  });
}