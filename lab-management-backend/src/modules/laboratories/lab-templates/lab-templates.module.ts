import { Module } from '@nestjs/common';
import { LabTemplatesController } from './lab-templates.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { RadiologyTemplate, RadiologyTemplateSchema } from '@/labflow-admin/radiology-templates/schema/radiology-template.schema';
import { LabTemplate, LabTemplateSchema } from './schemas/lab-template.schema';
import { LabTemplatesService } from './lab-templates.service';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [

    MongooseModule.forFeature([
      { name: LabTemplate.name, schema: LabTemplateSchema }, // NEW: Lab templates
    ]),
    
    MongooseModule.forFeature(
      [{ name: RadiologyTemplate.name, schema: RadiologyTemplateSchema }],
      'labflow_admin' // 👈 SuperAdmin DB
    ),
    TenantModule,
  ],
  controllers: [LabTemplatesController],
  providers: [LabTemplatesService],
})
export class LabTemplatesModule { }
