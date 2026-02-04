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
    BadRequestException,
} from '@nestjs/common';
import { LabService } from '@/modules/laboratories/labs/lab.service';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { LabsDataService } from './labs_data.service';
import { Throttle } from '@nestjs/throttler';
import { CreateLabDTO } from './dto/create-lab.dto';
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
    ) {
        return this.labsDataService.getAllLabsForAdmin(search, status);
    }

    @Get('admin/stats')
    @UseGuards(AdminAuthGuard)
    async getLabStats() {
        return this.labsDataService.getLabStatsForAdmin();
    }

    @Patch('admin/:id')
    @UseGuards(AdminAuthGuard)
    async updateLab(
        @Param('id') id: string,
        @Body() updates: any,
    ) {
        return this.labsDataService.updateLab(id, updates);
    }

    @Delete('admin/:id')
    @UseGuards(AdminAuthGuard)
    async deleteLab(@Param('id') id: string) {
        return this.labsDataService.deleteLab(id);
    }
}
