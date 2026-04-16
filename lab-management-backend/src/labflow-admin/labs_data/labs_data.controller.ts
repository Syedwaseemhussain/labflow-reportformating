import {
    Controller,
    Patch,
    Body,
    UseGuards,
    Get,
    Param,
    Query,
    Delete,
    Post,
    Req,
    BadRequestException,
} from '@nestjs/common';
import { LabService } from '@/modules/laboratories/labs/lab.service';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { LabsDataService } from './labs_data.service';
import { Throttle } from '@nestjs/throttler';
import { CreateLabDTO } from './dto/create-lab.dto';
import { UpdateLabStatusDto } from './dto/update-lab-status.dto';
import { Types } from 'mongoose';
import { UserDocument } from '@/modules/user-management/users/schemas/user.schema';

@UseGuards(AdminAuthGuard)
@Controller('labs-data')
export class LabsDataController {
    constructor(private readonly labsDataService: LabsDataService) { }


    @Throttle({ default: { limit: 3, ttl: 60 } })
    @UseGuards(AdminAuthGuard)
    @Post('lab/create')
    async createLab(@Body() createLabDto: CreateLabDTO) {
        try {
            const user = await this.labsDataService.create(createLabDto);
            const userObj = (user as UserDocument).toObject();

            const { password, ...userWithoutPassword } = userObj;

            // ✅ Type-safe lab ID access
            let labId: string | null = null;
            if (user.lab && user.lab instanceof Types.ObjectId) {
                labId = user.lab.toString();
            } else if (typeof user.lab === 'string') {
                labId = user.lab;
            }

            return {
                message: 'Lab created successfully',
                user: userWithoutPassword,
                labId: labId
            };

        } catch (error) {
            throw new BadRequestException(`Failed to create lab: ${error.message}`);
        }
    }

    // Super Admin Routes

    @Get('admin/all')
    @UseGuards(AdminAuthGuard)
    async getAllLabs(
        @Query('search') search: string = '',
        @Query('status') status: string = '',
        @Query('sortBy') sortBy: string = 'createdAt',
        @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '20',
    ) {
        return this.labsDataService.getAllLabsForAdmin(
            search, status, sortBy, sortOrder,
            Math.max(parseInt(page, 10) || 1, 1),
            Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100),
        );
    }

    @Get('admin/stats')
    @UseGuards(AdminAuthGuard)
    async getLabStats() {
        return this.labsDataService.getLabStatsForAdmin();
    }

    @Get('admin/:labId/activity')
    @UseGuards(AdminAuthGuard)
    async getLabActivity(@Param('labId') labId: string) {
        return this.labsDataService.getLabActivity(labId);
    }

    @Get('admin/:labId/stats')
    @UseGuards(AdminAuthGuard)
    async getLabStatsByDateRange(
        @Param('labId') labId: string,
        @Query('startDate') startDate: string,
        @Query('endDate') endDate: string,
        @Query('timezone') tz?: string,
    ) {
        if (!startDate || !endDate) {
            throw new BadRequestException('startDate and endDate are required');
        }
        return this.labsDataService.getLabStatsByDateRange(labId, startDate, endDate, tz);
    }

    @Patch('admin/:id/status')
    @UseGuards(AdminAuthGuard)
    async updateLabStatus(
        @Param('id') id: string,
        @Body() body: UpdateLabStatusDto,
        @Req() req: any,
    ) {
        const adminUser = req.user;
        return this.labsDataService.updateLabStatus(
            id,
            body.status,
            body.reason,
            adminUser._id || adminUser.id,
            adminUser.name || adminUser.email || 'Super Admin',
        );
    }

    @Patch('admin/:id')
    @UseGuards(AdminAuthGuard)
    async updateLab(
        @Param('id') id: string,
        @Body() updates: any,
        @Req() req: any,
    ) {
        const adminUser = req.user;
        return this.labsDataService.updateLab(id, updates, adminUser?._id || adminUser?.id, adminUser?.name || adminUser?.email);
    }

    @Delete('admin/:id')
    @UseGuards(AdminAuthGuard)
    async deleteLab(@Param('id') id: string, @Req() req: any) {
        const adminUser = req.user;
        return this.labsDataService.deleteLab(id, adminUser?._id || adminUser?.id, adminUser?.name || adminUser?.email);
    }
}
