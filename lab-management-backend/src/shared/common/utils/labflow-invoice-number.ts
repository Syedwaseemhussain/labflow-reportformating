import { Model } from 'mongoose';
import { LabFlowInvoiceCounter } from '@/labflow-admin/labflow-billing/schema/laflow-invoice-counter.schema';

export async function generateLabFlowInvoiceNumber(
    invoiceCounterModel: Model<LabFlowInvoiceCounter>,
    labShortCode: string,
    labId: string,
    prefix = 'LF-'
): Promise<string> {

    // Atomic increment ✅
    const counter = await invoiceCounterModel.findOneAndUpdate(
        { labShortCode },
        {
            $inc: { sequence: 1 },
            $set: { lastGeneratedAt: new Date(), labId }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const sequence = counter.sequence;
    const paddedSequence = sequence.toString().padStart(4, '0');

    // ✅ Final format match karo
    const invoiceNumber = `${prefix}-INV-${labShortCode}-${paddedSequence}`;

    // ✅ Counter me save karo last invoice number
    counter.lastInvoiceNumber = invoiceNumber;
    await counter.save();

    return invoiceNumber;
}
