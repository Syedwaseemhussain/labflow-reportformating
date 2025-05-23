import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Patch,
  UseGuards,
  ForbiddenException,
  Req,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('roles')
@UseGuards(JwtAuthGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  async create(@Body() dto: CreateRoleDto, @Req() req: any) {
    const labId = req.user.labId;
    return this.rolesService.create({ ...dto, lab: labId });
  }

  @Get()
  async findAll(@Req() req: any) {
    const labId = req.user.labId;
    return this.rolesService.findAll(labId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const labId = req.user.labId;
    const role = await this.rolesService.findById(id);
    if (role.lab?.toString() !== labId?.toString() && role.lab !== null) {
      throw new ForbiddenException("You can't access this role");
    }
    return role;
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateRoleDto, @Req() req: any) {
    const labId = req.user.labId;
    const role = await this.rolesService.findById(id);
    if (role.lab?.toString() !== labId?.toString() && role.lab !== null) {
      throw new ForbiddenException("You can't update this role");
    }
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    const labId = req.user.labId;
    const role = await this.rolesService.findById(id);
    if (role.lab?.toString() !== labId?.toString() && role.lab !== null) {
      throw new ForbiddenException("You can't delete this role");
    }
    return this.rolesService.remove(id);
  }
}
