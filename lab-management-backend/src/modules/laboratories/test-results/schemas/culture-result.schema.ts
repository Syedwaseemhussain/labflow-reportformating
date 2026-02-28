import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// 🔬 AntibioticResult
@Schema({ _id: false })
class AntibioticResult {
    @Prop({ required: true })
    name: string;

    @Prop({ enum: ['disk_diffusion', 'mic'], default: 'disk_diffusion' })
    method: string;

    @Prop({ required: true, enum: ['S', 'I', 'R'] })
    result: string;

    @Prop()
    micValue?: string;

    @Prop()
    zone?: number;
}
const AntibioticResultSchema = SchemaFactory.createForClass(AntibioticResult);

// 🔬 CultureOrganism
@Schema({ _id: false })
class CultureOrganism {
    @Prop({ required: true })
    name: string;

    @Prop()
    colonyCount?: string;

    @Prop()
    gramStain?: string;

    @Prop({ type: [AntibioticResultSchema], default: [] })
    antibiotics: AntibioticResult[];
}
const CultureOrganismSchema = SchemaFactory.createForClass(CultureOrganism);

// 🔬 CultureData
@Schema({ _id: false })
export class CultureData {
    @Prop({ required: true })
    specimenType: string;

    @Prop({ default: false })
    noGrowth: boolean;

    @Prop()
    incubationHours?: number;

    @Prop({ enum: ['aerobic', 'anaerobic', 'both', ''] })
    incubationCondition?: string;

    // ✅ Add temperature (default 37°C)
    @Prop({ default: 37 })
    temperature?: number;

    @Prop()
    gramStainPreliminary?: string;

    @Prop()                        // ← YEH ADD KARO
    remarks?: string;

    @Prop({ type: [CultureOrganismSchema], default: [] })
    organisms: CultureOrganism[];
}
export const CultureDataSchema = SchemaFactory.createForClass(CultureData);