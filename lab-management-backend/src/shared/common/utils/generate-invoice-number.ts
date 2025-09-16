import { Model } from 'mongoose';
import { PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema'; // adjust path if needed
import { InvoiceCounterSchema } from '@modules/finances/invoices/schemas/invoice-counter.schema';

/**
 * Generates a unique invoice number in the format:
 * INV-<SHORTCODE>-<YYYYMMDD>-<SEQ>
 * e.g., INV-GDC-20250421-0007
 */
// src/shared/common/utils/generate-invoice-number.ts
export async function generateInvoiceNumber(
  labShortCode: string,
  labId: string,
  invoiceCounterModel: Model<any>
) {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD
  const counterId = `${labShortCode}-${dateStr}`;
  const counter = await invoiceCounterModel.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  const padded = String(counter.seq).padStart(4, "0");
  return `${labShortCode}-INV-${dateStr}-${padded}`;
}
