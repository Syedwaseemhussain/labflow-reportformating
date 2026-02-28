import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabTestDocument = LabTest & Document;

// ===== ENUMS =====
export enum TestPhase {
  SAMPLE_COLLECTION = 'sample-collection',
  TEST_PERFORM = 'test-perform',
  RESULT_VERIFICATION = 'result-verification'
}
export enum ValueType {
  NUMBER = "number",
  TEXT = "text",
  BOOLEAN = "boolean",
  QUALITATIVE = "qualitative",
  TITER = "titer",
  GRADING = "grading",
  CATEGORICAL = "categorical",
  RANGE = "range",
  DROPDOWN = "dropdown"
}


// ===== SCHEMA =====
@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
})
export class LabTest {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
  labId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 100 })
  testName: string;

  @Prop({ type: [String], default: [], validate: [arrayLimit(5), 'Exceeds the limit of 5 short names'] })
  shortNames: string[];

  @Prop({ required: true })
  testCategory: string;

  @Prop({ required: true, trim: true, maxlength: 50 })
  testType: string;  // String, or convert to ObjectId later

  @Prop({ type: Number, min: 0, default: 0 })
  price: number;

  @Prop({ type: String, match: /^(\d+\s?(hours?|mins?|days?))$/i })
  timeRequired: string;

  // ===== PARAMETERS =====
  @Prop({
    type: [{
      name: { type: String, required: true, trim: true, index: true },
      unit: { type: String, trim: true },
      normalRange: { type: String, trim: true },
      valueType: { type: String, enum: Object.values(ValueType), default: ValueType.NUMBER },
      group: { type: String, trim: true, maxlength: 100 },
      _id: false
    }],
    default: []
  })
  parameters: Array<{
    name: { type: String, required: true },
    unit: { type: String, required: true },

    normalRange?: string;
    valueType: ValueType;
  }>;

  // ===== INVENTORY CONSUMABLES =====
  @Prop({
    type: [{
      itemId: { type: Types.ObjectId, ref: 'InventoryItem', required: true },
      quantity: { type: Number, required: true, min: 0.001 },
      unit: { type: String, default: 'pieces' },
      phase: { type: String, enum: Object.values(TestPhase), required: true },
      // Remove or strictly document custom (if needed!)
      _id: false
    }],
    default: [],
    validate: {
      validator: inventoryValidator,
      message: 'Duplicate inventory items for same phase'
    }
  })
  requiredInventory: Array<{
    itemId: Types.ObjectId;
    quantity: number;
    unit?: string;
    phase: TestPhase;
  }>;

  @Prop({ type: [String], default: [] })
  aliases: string[];


  @Prop({ type: Types.ObjectId, ref: 'GlobalTest' })
  globalTestId?: Types.ObjectId;

  @Prop({ default: false })
  hasClinicalInterpretation: boolean;

  @Prop({ type: String, default: null })
  clinicalInterpretationHtml?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  showGraph: boolean;

  @Prop({ type: Date, default: null })
  archivedAt: Date | null;

  //---- Culture test ------

  @Prop({ type: Boolean, default: false })
  isCultureTest: boolean;

  // Pre-defined antibiotic panels (lab customize kar sakta hai)
  @Prop({
    type: [{
      name: { type: String, required: true },
      category: { type: String },
      brandName: { type: String },
      route: { type: String },
      _id: false
    }],
    default: []
  })
  antibioticPanel: {
    name: string;
    category?: string;
    brandName?: string;
    route?: string;
  }[];

  // Specimen types this test accepts
  @Prop({ type: [String], default: [] })
  specimenTypes: string[];

  @Prop({
    type: {
      conditions: { type: String, default: 'Aerobic' },
      incubationTemp: { type: Number, default: 37 },
      incubationHours: { type: Number, default: 48 },
      media: { type: String },
      _id: false,
    },
    default: {}
  })
  protocolDefaults?: {
    conditions?: string;
    incubationTemp?: number;
    incubationHours?: number;
    media?: string;
  };

}

// ===== HELPER =====
function arrayLimit(limit: number) {
  return (val: any[]) => val.length <= limit;
}

function inventoryValidator(items: any[]) {
  const seen = new Set();
  return !items.some(item => {
    const key = `${item.itemId}-${item.phase}`;
    return seen.has(key) ? true : (seen.add(key), false);
  });
}

// ===== FINALIZATION =====
export const LabTestSchema = SchemaFactory.createForClass(LabTest);

LabTestSchema.index({ labId: 1, testName: 1 },
  { unique: true, name: 'idx_lab_test_name_unique', collation: { locale: 'en', strength: 2 } });
LabTestSchema.index({ labId: 1, testCategory: 1, isActive: 1 });
LabTestSchema.index({ labId: 1, testType: 1 });
LabTestSchema.index({ labId: 1, testName: 'text', aliases: 'text' },
  { name: 'idx_lab_test_search' }
);
LabTestSchema.index({ labId: 1, 'parameters.name': 1 });
LabTestSchema.index({ labId: 1, archivedAt: -1 }, {
  name: 'idx_lab_archived_date',
  partialFilterExpression: { archivedAt: { $ne: null } }
});
LabTestSchema.index({ labId: 1, 'requiredInventory.itemId': 1 });

