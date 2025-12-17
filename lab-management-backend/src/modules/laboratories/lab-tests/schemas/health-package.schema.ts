import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type HealthPackageDocument = HealthPackage & Document;

@Schema({
    timestamps: true,
    // toJSON: {
    //     transform: (doc, ret) => {
    //         ret.id = ret._id;
    //         delete ret._id;
    //         delete ret.__v;
    //         return ret;
    //     }
    // }
})
export class HealthPackage {
    @Prop({ required: true, trim: true, maxlength: 200 })
    name: string;

    @Prop({ trim: true, maxlength: 1000 })
    description?: string;

    // 🔐 Lab scoping
    @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
    labId: Types.ObjectId;

    // 🧪 Selected lab tests
    @Prop({
        type: [{ type: Types.ObjectId, ref: 'LabTest' }],
        required: true,
        validate: {
            validator: (tests: Types.ObjectId[]) => tests.length > 0,
            message: 'At least one test is required'
        }
    })
    testIds: Types.ObjectId[];

    // 💰 Discount
    @Prop({
        type: String,
        enum: ['percent', 'flat'],
        required: true,
    })
    discountType: 'percent' | 'flat';

    @Prop({ type: Number, default: 0, min: 0 })
    discountValue: number;

    // 💵 Calculated prices (BACKEND ONLY)
    @Prop({ type: Number, required: true, min: 0 })
    totalPrice: number;

    @Prop({ type: Number, required: true, min: 0 })
    finalPrice: number;

    // ⚙ Status
    @Prop({ type: Boolean, default: true, index: true })
    isActive: boolean;

    @Prop({ type: Boolean, default: false, index: true })
    isDeleted: boolean;

    // 👤 Audit
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    createdBy: Types.ObjectId;
}


export const HealthPackageSchema = SchemaFactory.createForClass(HealthPackage);

// Unique package name per lab
HealthPackageSchema.index({ labId: 1, name: 1 }, { unique: true });

// For filtering active packages
HealthPackageSchema.index({ labId: 1, isActive: 1, isDeleted: 1 });