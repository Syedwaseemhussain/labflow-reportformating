// generate-reference-id.ts
import { Model } from 'mongoose';

export async function generateReferenceId(
    labShortCode: string,
    labId: string,
    invoiceCounterModel: Model<any>
) {
    const now = new Date();
    const yearMonth = now.toISOString().slice(0, 7).replace("-", ""); // e.g. 202510
    const counterId = `${labShortCode}-${yearMonth}-ref`;

    const counter = await invoiceCounterModel.findOneAndUpdate(
        { _id: counterId },
        { $inc: { seq: 1 } },
        { upsert: true, new: true }
    );

    // ✅ CHANGE: Remove "REF-" and padding
    const sequenceNumber = counter.seq; // No padding
    
    // ✅ FINAL FORMAT: ASM1-202510-1
    return `${labShortCode}-${yearMonth}-${sequenceNumber}`;
}