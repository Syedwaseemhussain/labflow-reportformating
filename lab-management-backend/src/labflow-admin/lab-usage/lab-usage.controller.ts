// import {
//     Controller,
//     Get,
//     Post,
//     Param,
//     Query,
//     UseGuards,
//     ParseIntPipe,
//     DefaultValuePipe,
//     BadRequestException,
// } from '@nestjs/common';
// import { Types } from 'mongoose';
// import { LabUsageService } from './lab-usage.service';
// import { LabUsageQueryDto } from './dto/lab-usage-query.dto';
// import {
//     LabUsageResponseDto,
//     LabUsageDetailResponseDto,
// } from './dto/lab-usage-response.dto';
// import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';

// @Controller('admin/usage')
// @UseGuards(AdminAuthGuard)
// export class LabUsageController {
//     constructor(private readonly labUsageService: LabUsageService) { }

//     // --------------------------------------------------
//     // 📊 Get paginated labs usage (snapshot)
//     // --------------------------------------------------
//     @Get('labs')
//     async getAllLabsUsage(
//         @Query() query: LabUsageQueryDto,
//     ): Promise<{
//         data: LabUsageResponseDto[];
//         total: number;
//         pagination: { limit: number; skip: number };
//     }> {
//         const { data, total } =
//             await this.labUsageService.getAllLabsUsage(
//                 query.limit,
//                 query.skip,
//                 query.sortBy,
//                 query.sortOrder,
//             );

//         return {
//             data: data.map((item) => new LabUsageResponseDto(item)),
//             total,
//             pagination: {
//                 limit: query.limit,
//                 skip: query.skip,
//             },
//         };
//     }

//     // --------------------------------------------------
//     // 🔍 Get single lab snapshot
//     // --------------------------------------------------
//     @Get('labs/:labId')
//     async getLabUsage(
//         @Param('labId') labId: string,
//     ): Promise<LabUsageResponseDto> {
//         if (!Types.ObjectId.isValid(labId)) {
//             throw new BadRequestException('Invalid labId');
//         }

//         const usage = await this.labUsageService.getLabUsage(labId);

//         if (!usage) {
//             return new LabUsageResponseDto({
//                 labId,
//                 totalDocuments: 0,
//                 storageMB: 0,
//                 calculatedAt: new Date(),
//             });
//         }

//         return new LabUsageResponseDto(usage);
//     }

//     // --------------------------------------------------
//     // ⚡ Real-time lab storage (heavy operation)
//     // --------------------------------------------------
//     @Get('labs/:labId/realtime')
//     async getRealTimeLabUsage(
//         @Param('labId') labId: string,
//     ): Promise<LabUsageDetailResponseDto> {
//         if (!Types.ObjectId.isValid(labId)) {
//             throw new BadRequestException('Invalid labId');
//         }

//         const realtime =
//             await this.labUsageService.getRealTimeLabUsage(labId);

//         return new LabUsageDetailResponseDto({
//             ...realtime,
//             source: 'real-time',
//         });
//     }

//     // --------------------------------------------------
//     // 📈 Platform total storage
//     // --------------------------------------------------
//     @Get('storage/total')
//     async getTotalPlatformStorage(): Promise<{
//         totalStorageMB: number;
//         totalStorageGB: number;
//     }> {
//         return this.labUsageService.getTotalPlatformStorage();
//     }

//     // --------------------------------------------------
//     // 🏆 Top labs by storage
//     // --------------------------------------------------
//     @Get('labs/top')
//     async getTopLabs(
//         @Query('limit', new DefaultValuePipe(10), ParseIntPipe)
//         limit: number,
//     ): Promise<LabUsageResponseDto[]> {
//         const { data } =
//             await this.labUsageService.getAllLabsUsage(
//                 limit,
//                 0,
//                 'storageMB',
//                 'desc',
//             );

//         return data.map((item) => new LabUsageResponseDto(item));
//     }

//     // --------------------------------------------------
//     // 🔄 Manual update all labs (POST)
//     // --------------------------------------------------
//     @Post('update/all')
//     async triggerManualUpdate() {
//         return this.labUsageService.updateAllLabsUsage();
//     }

//     // --------------------------------------------------
//     // 🔄 Manual update specific lab (POST)
//     // --------------------------------------------------
//     @Post('update/:labId')
//     async triggerLabUpdate(
//         @Param('labId') labId: string,
//     ) {
//         if (!Types.ObjectId.isValid(labId)) {
//             throw new BadRequestException('Invalid labId');
//         }

//         return this.labUsageService.updateLabUsage(labId);
//     }
// }