import { RadiologyTemplate, RadiologyTemplateDocument } from '@/labflow-admin/radiology-templates/schema/radiology-template.schema';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { LabTemplate, LabTemplateDocument } from './schemas/lab-template.schema';
import { CreateLabTemplateDto } from './dto/create-lab-template.dto';
import { UpdateLabTemplateDto } from './dto/update-lab-template.dto';


@Injectable()
export class LabTemplatesService {
    constructor(
        @InjectModel(RadiologyTemplate.name, 'labflow_admin')
        private readonly adminTemplateModel: Model<RadiologyTemplateDocument>,

        //  Lab template model (lab-specific)
        @InjectModel(LabTemplate.name)
        private readonly labTemplateModel: Model<LabTemplateDocument>,
    ) { }

    async getGlobalTemplates(filters?: { modality?: string }) {
        const query: any = { status: 'ACTIVE' };

        if (filters?.modality) {
            query.modality = filters.modality;
        }

        return this.adminTemplateModel
            .find(query)
            .select('_id name modality status updatedAt')
            .sort({ updatedAt: -1 })
            .lean();
    }

    async getGlobalTemplateById(id: string) {
        if (!isValidObjectId(id)) throw new NotFoundException('Template not found');

        const tpl = await this.adminTemplateModel
            .findById(id)
            .select('_id name modality status updatedAt contentHtml suggestedTestNames')
            .lean();

        if (!tpl) throw new NotFoundException('Template not found');
        return tpl;
    }

    // ✅ NEW: Get lab templates
    async getMyTemplates(labId: string, filters?: { modality?: string }) {

        if (!Types.ObjectId.isValid(labId)) {
            throw new BadRequestException('Invalid Lab ID format');
        }
        const query: any = { labId: new Types.ObjectId(labId) };

        if (filters?.modality) {
            query.modality = filters.modality;
        }

        // TODO: Add labId filter from authenticated user
        // query.labId = currentUser.labId;

        return this.labTemplateModel
            .find(query)
            .select('_id name modality status updatedAt')
            .sort({ updatedAt: -1 })
            .lean();
    }

    // ✅ NEW: Get lab template detail
    async getMyTemplateById(id: string, labId?: string) {
        if (!isValidObjectId(id)) throw new NotFoundException('Template not found');

        if (!labId) {
            throw new BadRequestException('Lab ID is required for tenant isolation');
        }

        if (!Types.ObjectId.isValid(labId)) {
            throw new BadRequestException('Invalid Lab ID format');
        }
        const tpl = await this.labTemplateModel
            .findOne({
                _id: id,
                labId: new Types.ObjectId(labId)
            })
            .select('_id name modality status updatedAt contentHtml suggestedTestNames')
            .lean();

        if (!tpl) throw new NotFoundException('Template not found');
        return tpl;
    }

    // ✅ NEW: Import global template to lab
    async importGlobalTemplate(globalTemplateId: string, labId: string) {

        if (!Types.ObjectId.isValid(labId)) {
            throw new BadRequestException('Invalid Lab ID format');
        }

        if (!Types.ObjectId.isValid(globalTemplateId)) {
            throw new BadRequestException('Invalid Template ID format');
        }

        // 1. Get global template
        const globalTemplate = await this.getGlobalTemplateById(globalTemplateId);

        if (!globalTemplate) {
            throw new NotFoundException('Global template not found');
        }

        // 2. Check if already imported
        const existing = await this.labTemplateModel.findOne({
            labId: new Types.ObjectId(labId),
            originalGlobalId: new Types.ObjectId(globalTemplateId),
        });

        if (existing) {
            throw new ConflictException('Template already imported for this lab');
        }

        // 3. Create lab template
        const labTemplateData = {
            name: `${globalTemplate.name} (Copy)`,
            modality: globalTemplate.modality,
            contentHtml: globalTemplate.contentHtml,
            suggestedTestNames: globalTemplate.suggestedTestNames || [],
            status: 'DRAFT', // ✅ explicit & intentional
            labId: new Types.ObjectId(labId),
            originalGlobalId: new Types.ObjectId(globalTemplate._id.toString()), // ✅ FIX
            isImported: true,
        };

        const createdTemplate = await this.labTemplateModel.create(labTemplateData);

        return createdTemplate.toObject();
    }

    // ✅ NEW: Create lab template
    async createLabTemplate(dto: CreateLabTemplateDto, labId: string) {
        if (!Types.ObjectId.isValid(labId)) {
            throw new BadRequestException('Invalid Lab ID format');
        }

        const labTemplateData = {
            name: dto.name.trim(),
            modality: dto.modality,
            contentHtml: dto.contentHtml || '',
            status: dto.status || 'DRAFT',
            labId: new Types.ObjectId(labId),
            isImported: false,
            originalGlobalId: null,
        };

        const createdTemplate = await this.labTemplateModel.create(labTemplateData);
        return createdTemplate.toObject();
    }

    // ✅ NEW: Update lab template
    async updateLabTemplate(id: string, dto: UpdateLabTemplateDto, labId: string) {
        if (!isValidObjectId(id)) {
            throw new NotFoundException('Template not found');
        }

        if (!Types.ObjectId.isValid(labId)) {
            throw new BadRequestException('Invalid Lab ID');
        }

        // ✅ Check if template belongs to this lab first
        const template = await this.labTemplateModel.findOne({
            _id: new Types.ObjectId(id),
            labId: new Types.ObjectId(labId)  // ✅ TENANT ISOLATION
        });

        if (!template) {
            throw new NotFoundException('Template not found');
        }

        // Prepare update data
        const updateData: any = {};
        if (dto.name !== undefined) updateData.name = dto.name.trim();
        if (dto.modality !== undefined) updateData.modality = dto.modality;
        if (dto.contentHtml !== undefined) updateData.contentHtml = dto.contentHtml;
        if (dto.status !== undefined) updateData.status = dto.status;
        updateData.updatedAt = new Date();

        const updatedTemplate = await this.labTemplateModel.findOneAndUpdate(
            {
                _id: new Types.ObjectId(id),
                labId: new Types.ObjectId(labId)  // ✅ TENANT ISOLATION in UPDATE QUERY
            },
            updateData,
            {
                new: true,
                runValidators: true,
                select: '_id name modality status updatedAt contentHtml'
            }
        ).lean();

        return updatedTemplate;
    }

}
