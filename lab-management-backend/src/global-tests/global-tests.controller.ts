// src/modules/global-tests/global-tests.controller.ts
import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { GlobalTestsService } from './global-tests.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('global-tests')
export class GlobalTestsController {
  constructor(private readonly globalTestsService: GlobalTestsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.globalTestsService.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() body: any) {
    return this.globalTestsService.create(body);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.globalTestsService.update(id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.globalTestsService.delete(id);
  }




}
