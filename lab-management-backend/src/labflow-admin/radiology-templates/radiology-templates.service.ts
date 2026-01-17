import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  RadiologyTemplate,
  RadiologyTemplateDocument,
} from "./schema/radiology-template.schema";
import { CreateRadiologyTemplateDto } from "./dto/create-radiology-template.dto";
import { UpdateRadiologyTemplateDto } from "./dto/update-radiology-template.dto";

@Injectable()
export class RadiologyTemplatesService {
  constructor(
    @InjectModel(RadiologyTemplate.name, 'labflow_admin')
    private model: Model<RadiologyTemplateDocument>
  ) { }

  // LIST SYSTEM TEMPLATES
  async listSystemTemplates() {
    return this.model.find().sort({ updatedAt: -1 }).lean();
  }

  // GET BY ID
  async getById(id: string) {
    const tpl = await this.model.findById(id).lean();
    if (!tpl) throw new NotFoundException("Template not found");
    return tpl;
  }

  // CREATE NEW TEMPLATE
  async create(dto: CreateRadiologyTemplateDto) {
    return this.model.create({
      ...dto,
    });
  }

  async update(id: string, dto: UpdateRadiologyTemplateDto) {
    const updated = await this.model.findByIdAndUpdate(
      id,
      {
        ...dto,
        updatedAt: new Date(),
      },
      { new: true } // Return the updated document
    );

    if (!updated) throw new NotFoundException("Template not found");
    return updated;
  }
  

}
