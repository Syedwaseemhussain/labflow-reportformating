import { z } from "zod";

function makeNumStringField(msg: string) {
  return z.preprocess(
    (val) => typeof val === "number" ? String(val) : (val ?? ""),
    z.string().optional().refine(val => val === "" || !isNaN(Number(val)), {
      message: msg
    })
  );
}

export const parameterSchema = z.object({
  name: z.string().min(1, "Parameter name required"),
  unit: z.string().min(1, "Unit required"),
  min: makeNumStringField("Min must be a number"),
  max: makeNumStringField("Max must be a number"),
  maleMin: makeNumStringField("Male Min must be a number"),
  maleMax: makeNumStringField("Male Max must be a number"),
  femaleMin: makeNumStringField("Female Min must be a number"),
  femaleMax: makeNumStringField("Female Max must be a number"),
  isGenderSpecific: z.boolean().optional(),
});
