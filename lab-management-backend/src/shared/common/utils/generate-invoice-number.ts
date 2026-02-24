import { ClientSession, Model, Types } from 'mongoose';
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
  labId: Types.ObjectId,
  invoiceCounterModel: Model<any>,
  session?: ClientSession
) {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD
  const counterId = `${labShortCode}-${labId.toString()}-${dateStr}`;
  const counter = await invoiceCounterModel.findOneAndUpdate(
    { _id: counterId },
    {
      $inc: { seq: 1 },
      $setOnInsert: {
        labShortCode,
        labId: labId.toString(),
        date: dateStr,
        createdAt: new Date()
      }
    },
    { upsert: true, new: true, session }
  );
  const padded = (counter.seq);
  return `${labShortCode}-INV-${dateStr}-${padded}`;
}
