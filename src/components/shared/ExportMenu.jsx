import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadFile, toCsv } from "@/lib/tracker";

export default function ExportMenu({ columns, rows, filename = "export", title = "Export", size = "sm" }) {
  const exportCsv = () => {
    downloadFile(`${filename}.csv`, toCsv(columns, rows));
  };

  const exportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const margin = 32;
    let y = margin;
    doc.setFontSize(14);
    doc.text(title, margin, y);
    y += 16;
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(`Exported ${new Date().toISOString().slice(0, 10)} · ${rows.length} rows`, margin, y);
    y += 16;
    doc.setTextColor(17);
    doc.setFontSize(9);
    const header = columns.map((col) => col.header).join("  |  ");
    doc.text(header, margin, y);
    y += 12;
    doc.setFontSize(8);
    const pageHeight = doc.internal.pageSize.getHeight();
    rows.forEach((row) => {
      const line = columns.map((col) => String(col.value(row) ?? "")).join("  |  ");
      const wrapped = doc.splitTextToSize(line, doc.internal.pageSize.getWidth() - margin * 2);
      if (y + wrapped.length * 10 > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(wrapped, margin, y);
      y += wrapped.length * 10 + 4;
    });
    doc.save(`${filename}.pdf`);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={size}>
          <Download className="mr-1.5 h-3.5 w-3.5" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportCsv}>
          <FileSpreadsheet className="mr-2 h-4 w-4" />
          CSV / Excel
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportPdf}>
          <FileText className="mr-2 h-4 w-4" />
          PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => window.print()}>Print</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}