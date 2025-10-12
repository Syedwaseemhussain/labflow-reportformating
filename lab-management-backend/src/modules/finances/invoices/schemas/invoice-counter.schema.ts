// src/shared/common/schemas/invoice-counter.schema.ts
import { Schema, model } from "mongoose";
export const InvoiceCounterSchema = new Schema({
  _id: { type: String, required: true }, // e.g. LAB1-20250913
  type: { type: String, enum: ["invoice", "reference"], required: true },
  seq: { type: Number, default: 0 },
});
export const InvoiceCounter = model("InvoiceCounter", InvoiceCounterSchema, "invoicecounters");
