import { Body, Controller, Get, Param, Patch, Post, Query, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { LabTemplatesService } from './lab-templates.service';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { CreateLabTemplateDto } from './dto/create-lab-template.dto';
import { UpdateLabTemplateDto } from './dto/update-lab-template.dto';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('lab-templates')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LabTemplatesController {
    constructor(private readonly service: LabTemplatesService) { }

    @Get('global')
    async getGlobalTemplates(@Query('modality') modality?: string) {
        const templates = await this.service.getGlobalTemplates({ modality });
        return { templates };
    }

    // ✅ NEW: Single global template (full detail for preview)
    @Get('global/:id')
    async getGlobalTemplateById(@Param('id') id: string) {
        const template = await this.service.getGlobalTemplateById(id);
        return { template };
    }

    // ✅ NEW: Import global template to lab
    @Post('import/:id')
    async importGlobalTemplate(@Param('id') id: string, @Req() req) {
        const labId = req.user.labId;
        if (!labId) {
            throw new UnauthorizedException('Lab ID not found');
        }
        const template = await this.service.importGlobalTemplate(id, labId);
        return {
            success: true,
            message: 'Template imported successfully',
            template
        };
    }

    // ✅ NEW: Get my lab templates
    @Get('my')
    //@RequirePermissions (['view_templates'])
    async getMyTemplates(@Req() req, @Query('modality') modality?: string) {
        const labId = req.user.labId;
        if (!labId) {
            throw new UnauthorizedException('Lab ID not found');
        }
        const templates = await this.service.getMyTemplates(labId, { modality });
        return { templates };
    }

    // ✅ NEW: Get my template detail
    @Get('my/:id')
   // @RequirePermissions (['view_templates'])
    async getMyTemplateById(@Param('id') id: string, @Req() req) {
        const labId = req.user.labId;
        if (!labId) {
            throw new UnauthorizedException('Lab ID not found');
        }
        const template = await this.service.getMyTemplateById(id, labId);
        return { template };
    }

    // ✅ NEW: Create lab template
    @Post('my')
    @RequirePermissions(['create_templates']) 
    async createLabTemplate(@Body() createDto: CreateLabTemplateDto, @Req() req) {
        const labId = req.user.labId;
        if (!labId) {
            throw new UnauthorizedException('Lab ID not found');
        }
        const template = await this.service.createLabTemplate(createDto, labId);
        return {
            success: true,
            message: 'Template created successfully',
            template
        };
    }

    // ✅ NEW: Update lab template
    @Patch('my/:id')
    @RequirePermissions(['edit_templates'])
    async updateLabTemplate(@Param('id') id: string, @Body() updateDto: UpdateLabTemplateDto, @Req() req) {
        const labId = req.user.labId; // ✅ LabId lein
        if (!labId) {
            throw new UnauthorizedException('Lab ID not found');
        }
        const template = await this.service.updateLabTemplate(id, updateDto, labId);
        return {
            success: true,
            message: 'Template updated successfully',
            template
        };
    }
}
