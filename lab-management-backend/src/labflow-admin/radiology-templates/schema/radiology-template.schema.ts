import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { RadiologyModality, TemplateStatus } from "../dto/create-radiology-template.dto";

export type RadiologyTemplateDocument = RadiologyTemplate & Document;

@Schema({ timestamps: true })
export class RadiologyTemplate {
    @Prop({ required: true, trim: true })
    name: string;

    @Prop({
        required: true,
        enum: Object.values(RadiologyModality),
    })
    modality: RadiologyModality;

    @Prop({ type: [String], default: [] })
    suggestedTestNames: string[];

    @Prop({ required: true })
    contentHtml: string;

    @Prop({
        enum: Object.values(TemplateStatus),
        default: TemplateStatus.DRAFT,
    })
    status: TemplateStatus;
}

export const RadiologyTemplateSchema =
    SchemaFactory.createForClass(RadiologyTemplate);
