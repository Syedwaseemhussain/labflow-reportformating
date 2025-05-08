// src/global-tests/global-tests.controller.ts

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { GlobalTestsService } from './global-tests.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateGlobalTestDto } from './dto/create-global-test.dto';
import { UpdateGlobalTestDto } from './dto/update-global-test.dto';

@UseGuards(JwtAuthGuard)
@Controller('global-tests')
export class GlobalTestsController {
  constructor(private readonly globalTestsService: GlobalTestsService) {}

  @Get()
  findAll() {
    return this.globalTestsService.findAll();
  }

  @Post()
  create(@Body() createDto: CreateGlobalTestDto) {
    return this.globalTestsService.create(createDto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateGlobalTestDto) {
    return this.globalTestsService.update(id, updateDto);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.globalTestsService.delete(id);
  }
}
