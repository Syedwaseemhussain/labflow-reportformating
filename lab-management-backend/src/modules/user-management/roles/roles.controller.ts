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
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';

@Controller('roles')
@UseGuards(JwtAuthGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  async create(@Body() dto: CreateRoleDto, @Req() req: any) {
    return this.rolesService.create(dto, req.user.labId);
  }


  @Get()
  async findAll(@Req() req: any) {
    return this.rolesService.findAll(req.user.labId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    return this.rolesService.findById(id, req.user.labId); // ✅ already scoped
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateRoleDto, @Req() req: any) {
    return this.rolesService.update(id, dto, req.user.labId); // ✅ already scoped + protected
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    return this.rolesService.remove(id, req.user.labId); // ✅ already scoped + protected
  }
}
