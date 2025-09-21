import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GlobalTestsService } from './global-tests.service';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CreateGlobalTestDto } from './dto/create-global-test.dto';
import { UpdateGlobalTestDto } from './dto/update-global-test.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GlobalTest, GlobalTestDocument } from './schemas/global-test.schema';
import { GetGlobalTestsDto } from './dto/get-global-tests.dto';


@UseGuards(JwtAuthGuard)
@Controller('global-tests')
export class GlobalTestsController {
  constructor(
    private readonly globalTestsService: GlobalTestsService,

    @InjectModel(GlobalTest.name)
    private globalTestModel: Model<GlobalTestDocument>,
  ) {}

  @Get()
async findAll(@Query() query: GetGlobalTestsDto) {
  return this.globalTestsService.findAll(query);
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

  // ✅ New route for alias suggestions
  @Get('suggest-aliases')
  async suggestGlobalAliases(@Query('search') search: string) {
    const regex = new RegExp(search, 'i');

    const results = await this.globalTestModel.find({
      $or: [
        { testName: regex },
        { aliases: regex },
        { shortNames: regex },
      ],
    }).limit(10);

    const suggestions = [
      ...results.map(r => r.testName),
      ...results.flatMap(r => r.aliases || []),
      ...results.flatMap(r => r.shortNames || []),
    ];

    return Array.from(new Set(suggestions.map(s => s.trim())));
  }
}
