import { Controller, Post, Get, Body, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { SampleCollectionService } from './sample-collection.service';
import { CreateSampleCollectionDto } from './dto/create-sample-collection.dto';

@Controller('sample-collections')
@UseGuards(JwtAuthGuard)
export class SampleCollectionController {
  constructor(private readonly sampleCollectionService: SampleCollectionService) {}



  @Get("pending")
  async getPendingSamples(@Req() req) {
    const labId = req.user.labId;
    console.log("Sample Collection: labId from req.user:", labId);
    return this.sampleCollectionService.getPendingSamplePatients(labId);
  }


  @Post()
  async create(@Body() dto: CreateSampleCollectionDto, @Req() req) {
    const labId = req.user.labId;
    return this.sampleCollectionService.createSampleCollection(labId, dto);
  }

  @Get()
  async findAll(@Req() req) {
    const labId = req.user.labId;
    return this.sampleCollectionService.getSampleCollections(labId);
  }
}
