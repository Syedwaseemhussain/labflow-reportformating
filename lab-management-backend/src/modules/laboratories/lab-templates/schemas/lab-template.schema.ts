import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabTemplateDocument = LabTemplate & Document;

@Schema({ timestamps: true })
export class LabTemplate {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  modality: string;

  @Prop({ type: String, required: true })
  contentHtml: string;

  @Prop([String])
  suggestedTestNames: string[];

  @Prop({ default: 'DRAFT' })
  status: 'ACTIVE' | 'DRAFT' | 'INACTIVE';

  @Prop({ required: true, type: Types.ObjectId })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'RadiologyTemplate' })
  originalGlobalId: Types.ObjectId;

  @Prop({ default: false })
  isImported: boolean;
}
export const LabTemplateSchema = SchemaFactory.createForClass(LabTemplate);

// 1️⃣ UNIQUE TEMPLATE NAME PER LAB (CRITICAL)
LabTemplateSchema.index(
  { labId: 1, name: 1 },
  {
    unique: true,
    name: 'idx_lab_template_name_unique',
    collation: { locale: 'en', strength: 2 } // Case-insensitive
  }
);

// 2️⃣ ACTIVE TEMPLATES BY MODALITY (CATALOG VIEW)
LabTemplateSchema.index(
  { labId: 1, modality: 1, status: 1 },
  { name: 'idx_lab_modality_status' }
);

// 3️⃣ SEARCH BY SUGGESTED TESTS (IF NEEDED)
LabTemplateSchema.index(
  { labId: 1, suggestedTestNames: 1 },
  {
    name: 'idx_suggested_tests',
    sparse: true // Only for templates with suggested tests
  }
);

// 4️⃣ IMPORTED TEMPLATES MANAGEMENT
LabTemplateSchema.index(
  { labId: 1, isImported: 1, createdAt: -1 },
  { name: 'idx_lab_imported_templates' }
);

// 6️⃣ GLOBAL TEMPLATE REFERENCE (IF COMMON QUERY)
LabTemplateSchema.index(
  { originalGlobalId: 1, labId: 1 },
  {
    name: 'idx_global_template_ref',
    sparse: true // Only for imported templates
  }
);



