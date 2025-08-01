import { UsePipes, ValidationPipe, Controller, Post, Get, Param, Body, Req, UseGuards, Query, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { SampleCollectionService } from './sample-collection.service';
import { CreateSampleCollectionDto } from './dto/create-sample-collection.dto';

@Controller('sample-collections')
@UseGuards(JwtAuthGuard)
export class SampleCollectionController {
  constructor(private readonly sampleCollectionService: SampleCollectionService) {}


  @UsePipes(new ValidationPipe({ whitelist: true }))
    @Post()
      async create(@Body() dto: CreateSampleCollectionDto, @Req() req) {
          console.log("Sample collection create called", dto, req.user);
        const labId = req.user.labId;
        return this.sampleCollectionService.createSampleCollection(dto, labId);
      }


  @Get('pending')
  async getPendingPatientsPaginated(
    @Req() req,
    @Query('page') page: string = "1",
    @Query('limit') limit: string = "20",
    @Query('search') search?: string,
    @Query('fromDate') fromDate?: string,  // New date filter (YYYY-MM-DD format)
    @Query('toDate') toDate?: string       // New date filter (YYYY-MM-DD format)
  ) {
    const labId = req.user.labId;
    // No explicit return type in controller!
    return this.sampleCollectionService.getPendingPatientsPaginated(
      labId,
      Number(page),
      Number(limit),
      {
            search,
            fromDate,  // Pass to service
            toDate     // Pass to service
      }
    );
  }

 @Get("available-items")
 async getAvailableSampleItems(
   @Req() req,
   @Query() query: any
 ) {
   let labId = req.user.labId; // <-- JWT se labId nikaal lo (yeh preferred hai)
   let { testIds } = query;

   if (typeof testIds === "string") {
     testIds = testIds.split(",");
   }
   // Defensive fallback for manual query testing (sirf dev ke liye)
   if (!labId && query.labId) labId = query.labId;

   if (!labId) throw new BadRequestException("labId is required.");

   return this.sampleCollectionService.getSampleInventoryForTests(labId, testIds);
 }








  @Get()
  async findAll(@Req() req) {
    const labId = req.user.labId;
    return this.sampleCollectionService.getSampleCollections(labId);
  }
}
