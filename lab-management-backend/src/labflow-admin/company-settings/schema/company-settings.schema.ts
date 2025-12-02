import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CompanySettingsDocument = HydratedDocument<CompanySettings>;

@Schema({ timestamps: true })
export class CompanySettings {
    @Prop({ default: '' })
    companyName: string;

    @Prop({ default: '' })
    companyAddress: string;

    @Prop({ default: '' })
    companyCity: string;

    @Prop({ default: '' })
    companyEmail: string;

    @Prop({ default: '' })
    companyPhone: string;

    @Prop({ default: '' })
    companyLogo: string;
}

export const CompanySettingsSchema = SchemaFactory.createForClass(CompanySettings);
