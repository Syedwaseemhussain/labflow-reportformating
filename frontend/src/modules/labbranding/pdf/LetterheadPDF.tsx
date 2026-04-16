import type { RefObject } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import type { LetterheadConfig } from "../utils/Letterheadconfig";

export {
  LetterheadPDFHeader,
  LetterheadPDFFooter,
  LetterheadPDFWatermark,
} from "./LetterheadPDFRenderer";

export interface ExportLetterheadPDFOptions {
  previewRef: RefObject<HTMLElement | null>;
  config?: LetterheadConfig;
  fileName?: string;
  scale?: number;
  backgroundColor?: string;
}

function sanitizeFileName(fileName: string) {
  const trimmed = (fileName || "letterhead.pdf").trim();
  const safe = trimmed.replace(/[\\/:*?"<>|]+/g, "_");
  return safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`;
}

export async function exportLetterheadToPDF(
  previewRef: RefObject<HTMLElement | null>,
  _config?: LetterheadConfig,
  fileName = "letterhead.pdf"
) {
  if (!previewRef.current) {
    throw new Error("Letterhead preview element not found");
  }

  const canvas = await html2canvas(previewRef.current, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
    allowTaint: false,
  });

  const imageData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imageHeight = (canvas.height * pageWidth) / canvas.width;

  let heightLeft = imageHeight;
  let position = 0;

  pdf.addImage(imageData, "PNG", 0, position, pageWidth, imageHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imageHeight;
    pdf.addPage();
    pdf.addImage(imageData, "PNG", 0, position, pageWidth, imageHeight);
    heightLeft -= pageHeight;
  }

  pdf.save(sanitizeFileName(fileName));
}

export async function exportLetterheadToPDFWithOptions({
  previewRef,
  config,
  fileName = "letterhead.pdf",
}: ExportLetterheadPDFOptions) {
  await exportLetterheadToPDF(previewRef, config, fileName);
}

export default {
  exportLetterheadToPDF,
  exportLetterheadToPDFWithOptions,
};
