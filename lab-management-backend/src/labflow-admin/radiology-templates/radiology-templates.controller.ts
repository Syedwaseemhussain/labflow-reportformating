import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { RadiologyTemplatesService } from "./radiology-templates.service";
import { CreateRadiologyTemplateDto } from "./dto/create-radiology-template.dto";
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminAuthGuard } from "../admin_auth/strategies/admin-auth.guard";
import { UpdateRadiologyTemplateDto } from "./dto/update-radiology-template.dto";


@ApiTags('radiology-templates')
@ApiBearerAuth()
@Controller("labflow/radiology-templates")
export class RadiologyTemplatesController {
    constructor(private service: RadiologyTemplatesService) { }

    @UseGuards(AdminAuthGuard)
    @Get()
    list() {
        return this.service.listSystemTemplates();
    }
    @UseGuards(AdminAuthGuard)
    @Get(":id")
    get(@Param("id") id: string) {
        return this.service.getById(id);
    }

    @UseGuards(AdminAuthGuard)
    @Post()
    create(@Body() dto: CreateRadiologyTemplateDto) {
        return this.service.create(dto);
    }

    @UseGuards(AdminAuthGuard)
    @Patch(":id")
    update(@Param("id") id: string, @Body() dto: UpdateRadiologyTemplateDto) {
        return this.service.update(id, dto);
    }

}
