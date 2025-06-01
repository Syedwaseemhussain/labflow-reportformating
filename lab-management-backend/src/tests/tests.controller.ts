import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { TestsService } from './tests.service';
import { CreateTestDto } from './dto/create-test.dto';
import { UpdateTestDto } from './dto/update-test.dto';
import { Test } from './schemas/test.schema';
import { NotFoundException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';


@Controller('tests')
export class TestsController
{
  constructor(private readonly testsService: TestsService) {}


  @Post()
    @UseGuards(JwtAuthGuard)
    async create(@Body() createTestDto: CreateTestDto, @Req() req) {
      return this.testsService.create(createTestDto, req.user); // ✅ Pass user from JWT
    }


  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string, @Req() req) {
    return this.testsService.findOne(id, req.user); // ✅ Correct lab isolation
  }


  @Get()
    @UseGuards(JwtAuthGuard)
    async findAll(@Req() req) {
      return this.testsService.findAllByLab(req.user.labId); // ✅ Scoped by labId
    }



    @Patch(':id')
    @UseGuards(JwtAuthGuard)
    async update(
      @Param('id') id: string,
      @Body() updateTestDto: UpdateTestDto,
      @Req() req
    )
      {
         const updatedTest = await this.testsService.update(id, updateTestDto, req.user); // ✅ Include user
         if (!updatedTest) {
               throw new NotFoundException(`Test with ID ${id} not found`);
             }
             return updatedTest;
      }

    @Delete(':id')
    @UseGuards(JwtAuthGuard)
    async remove(@Param('id') id: string, @Req() req) {
        console.log("🔥 DELETE reached with ID:", id);
      return this.testsService.remove(id, req.user); // ✅ Include user
    }
  }


