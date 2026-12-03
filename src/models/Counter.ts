import mongoose, { Schema, type Document, type Model } from "mongoose";

/** Atomic sequence counters (order numbers per day, receipt numbers). */
export interface ICounter extends Document {
  seq: number;
}

const CounterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

export const Counter: Model<ICounter> =
  (mongoose.models.Counter as Model<ICounter>) || mongoose.model<ICounter>("Counter", CounterSchema);
