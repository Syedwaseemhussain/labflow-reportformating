import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
  BadRequestException,
  Query,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { InventoryService } from './inventory.service';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';

@Controller('inventory')
@UseGuards(JwtAuthGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post()
  async create(@Body() dto: CreateInventoryItemDto, @CurrentUser() user: any) {
    if (!user.labId) throw new BadRequestException('Missing labId in user token');
    if (!user.labShortCode) throw new BadRequestException('Missing labShortCode in user token');

    // Always ObjectId for labId
    const labId = toObjectId(user.labId, 'labId');
    const itemId = `${user.labShortCode}-ITM-${Math.floor(1000 + Math.random() * 9000)}`;

    // Inject itemId and labId into payload
    const payload = {
      ...dto,
      itemId,
      labId,    // this is saved as ObjectId in schema
    };

    return this.inventoryService.create(payload, labId);
  }
//-----Import from Labflow Inventory Items---------
  @Post('import')
  async importFromBuiltin(
    @Body('builtinItemId') builtinItemId: string,
    @CurrentUser() user: any
  ) {
    const labId = toObjectId(user.labId, 'labId');
    // Lab short code also needed for itemId generation in service:
    const labShortCode = user.labShortCode;
    return this.inventoryService.importFromBuiltin(builtinItemId, labId, labShortCode);
  }

//------Check Imported Inventory Items----------
    @Get('imported-builtin-ids')
    async getImportedBuiltinItemIds(@CurrentUser() user: any) {
      const labId = toObjectId(user.labId, 'labId');
      return this.inventoryService.findImportedBuiltinItemIds(labId);
    }


  @Get()
  async findAll(@Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    return this.inventoryService.findAll({ labId });
  }

  // GET /inventory/items — for dropdown/list, only non-deleted!
    @Get('items')
    async getDropdownItems(
      @Req() req,
      @Query('page') page = 1,
      @Query('pageSize') pageSize = 25,
      @Query('search') search = '',
      @Query('category') category = ''
    ) {
      if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
      const labId = toObjectId(req.user.labId, 'labId');

      const result = await this.inventoryService.findPaginatedDropdownItems(
        labId,
        Math.max(1, Number(page) || 1),
        Math.max(1, Math.min(Number(pageSize) || 25, 200)),
        search,
        category
      );

      return {
        items: result.items,
        total: result.total,
        page: Number(page),
        pageSize: Number(pageSize)
      };
    }


  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const objId = toObjectId(id, 'item id');
    return this.inventoryService.findOne(objId, labId);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto, @Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const objId = toObjectId(id, 'item id');
    return this.inventoryService.update(objId, dto, labId);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const objId = toObjectId(id, 'item id');
    return this.inventoryService.softDelete(objId, labId);
  }

}

// --- Utility function for robust conversion and error reporting ---
function toObjectId(id: string, label: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException(`${label} is not a valid ObjectId`);
  }
  return new Types.ObjectId(id);
}
