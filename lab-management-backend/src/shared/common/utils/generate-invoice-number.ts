import { Model } from 'mongoose';
import { PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema'; // adjust path if needed

/**
 * Generates a unique invoice number in the format:
 * INV-<SHORTCODE>-<YYYYMMDD>-<SEQ>
 * e.g., INV-GDC-20250421-0007
 */
export async function generateInvoiceNumber(
  labShortCode: string,
  labId: string,
  model: Model<PatientTestDocument>
): Promise<string> {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, ''); // e.g., 20250421

  const count = await model.countDocuments({
    lab: labId,
    visitDate: today.toDateString(), // scoped per lab per visit date
  });

  const paddedSeq = (count + 1).toString().padStart(4, '0');
  const short = labShortCode?.toUpperCase() || 'XXX';

  return `${short}-INV-${dateStr}-${paddedSeq}`;

}
