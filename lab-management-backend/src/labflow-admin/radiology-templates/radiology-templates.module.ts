import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
    RadiologyTemplate,
    RadiologyTemplateSchema,
} from "./schema/radiology-template.schema";
import { RadiologyTemplatesService } from "./radiology-templates.service";
import { RadiologyTemplatesController } from "./radiology-templates.controller";

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: RadiologyTemplate.name, schema: RadiologyTemplateSchema },
        ], 'labflow_admin',
        ),
    ],
    controllers: [RadiologyTemplatesController],
    providers: [RadiologyTemplatesService],
})
export class RadiologyTemplatesModule { }
