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
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) { }

  @Post()
  @RequirePermissions({ permissions: ['create_role'] })
  async create(@Body() dto: CreateRoleDto, @Req() req: any) {
    return this.rolesService.create(dto, req.user.labId);
  }


  @Get()
  //@RequirePermissions({ permissions: ['view_roles'] })
  async findAll(@Req() req: any) {
    return this.rolesService.findAll(req.user.labId);
  }

  @Get(':id')
  @RequirePermissions({ permissions: ['view_roles'] })
  async findOne(@Param('id') id: string, @Req() req: any) {
    return this.rolesService.findById(id, req.user.labId); // ✅ already scoped
  }

  @Patch(':id')
  @RequirePermissions({ permissions: ['update_role'] })
  async update(@Param('id') id: string, @Body() dto: UpdateRoleDto, @Req() req: any) {
    return this.rolesService.update(id, dto, req.user.labId); // ✅ already scoped + protected
  }

  @Delete(':id')
  @RequirePermissions({ permissions: ['delete_role'] })
  async remove(@Param('id') id: string, @Req() req: any) {
    return this.rolesService.remove(id, req.user.labId); // ✅ already scoped + protected
  }
}
