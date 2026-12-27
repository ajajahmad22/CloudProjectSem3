import mongoose, { Schema, Model } from "mongoose";
import { EstimateResult, WorkloadInput } from "@/lib/types";

export interface IScenario {
  shortId: string;
  name: string;
  input: WorkloadInput;
  result: EstimateResult;
  createdAt: Date;
}

const ScenarioSchema = new Schema<IScenario>(
  {
    shortId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    input: { type: Schema.Types.Mixed, required: true },
    result: { type: Schema.Types.Mixed, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Scenario: Model<IScenario> =
  mongoose.models.Scenario ||
  mongoose.model<IScenario>("Scenario", ScenarioSchema);
