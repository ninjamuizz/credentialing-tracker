import { inflateRawSync } from "node:zlib";

// Read only workbook XML. Never extract archive paths to a filesystem.
export function workbookXml(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  let end = bytes.length - 22;
  for (; end >= Math.max(0, bytes.length - 65557); end--) {
    if (view.getUint32(end, true) === 0x06054b50) break;
  }
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error("The Excel workbook is not a valid XLSX file.");
  const count = view.getUint16(end + 10, true);
  if (count > 1000) throw new Error("This workbook has too many parts. Upload only the status sheet.");
  let offset = view.getUint32(end + 16, true), total = 0;
  const files = new Map();
  for (let index = 0; index < count; index++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) throw new Error("The workbook directory is damaged.");
    const flags = view.getUint16(offset + 8, true), method = view.getUint16(offset + 10, true);
    const compressed = view.getUint32(offset + 20, true), size = view.getUint32(offset + 24, true);
    const nameSize = view.getUint16(offset + 28, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameSize));
    const local = view.getUint32(offset + 42, true);
    offset += 46 + nameSize + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    if (!/^xl\/.*\.(xml|rels)$/.test(name)) continue;
    total += size;
    if (size > 8 * 1024 * 1024 || total > 20 * 1024 * 1024 || flags & 1 || ![0, 8].includes(method)) throw new Error("Use an unencrypted status workbook smaller than 5 MB.");
    if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50) throw new Error("The workbook contains a damaged part.");
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    if (start + compressed > bytes.length) throw new Error("The workbook is incomplete.");
    const packed = bytes.subarray(start, start + compressed);
    const unpacked = method === 8 ? inflateRawSync(packed, { maxOutputLength: 8 * 1024 * 1024 }) : packed;
    if (unpacked.length !== size) throw new Error("The workbook contains a damaged part.");
    files.set(name, decoder.decode(unpacked));
  }
  return files;
}