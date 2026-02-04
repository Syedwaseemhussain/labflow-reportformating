import { Schema } from 'mongoose';

export const ExpenseCounterSchema = new Schema(
    {
        labId: { type: Schema.Types.ObjectId, required: true },
        date: { type: String, required: true },
        seq: { type: Number, default: 0 },
    },
    { timestamps: true }
);
