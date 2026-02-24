// generate-reference-id.ts
import { ClientSession, Model, Types } from 'mongoose';

export async function generateReferenceId(
  labShortCode: string,
  labId: Types.ObjectId,
  invoiceCounterModel: Model<any>,
  session?: ClientSession
): Promise<string> {

  const now = new Date();
  const yearMonth = now.toISOString().slice(0, 7).replace("-", "");

  const counterId = `${labId.toString()}-${yearMonth}-ref`;

  const counter = await invoiceCounterModel.findOneAndUpdate(
    { _id: counterId },
    {
      $inc: { seq: 1 },
      $setOnInsert: {
        labId, // keep ObjectId if schema uses ObjectId
        period: yearMonth,
        type: "reference",
        createdAt: new Date()
      }
    },
    { upsert: true, new: true, session }
  );

  if (!counter) {
    throw new Error("Reference counter generation failed");
  }

  const sequenceNumber = counter.seq.toString().padStart(4, "0");

  return `${labShortCode}-${yearMonth}-${sequenceNumber}`;
}