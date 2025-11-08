// src/shared/common/schemas/counter.schema.ts
import { Schema, model } from "mongoose";

export const CounterSchema = new Schema({
    _id: { type: String, required: true }, // e.g. "inventory_LAB001"
    seq: { type: Number, default: 0 },
    description: { type: String },
    createdAt: { type: Date, default: Date.now },
});

export const Counter = model("Counter", CounterSchema, "counters");