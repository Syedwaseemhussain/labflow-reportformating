import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VersionTracking, VersionTrackingSchema } from './schema/version-tracking.schema';
import { VersionTrackingService } from './version-tracking.service';
import { VersionTrackingController } from './version-tracking.controller';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: VersionTracking.name, schema: VersionTrackingSchema },
        ],
            'labflow_admin'
        ),
    ],
    controllers: [VersionTrackingController],
    providers: [VersionTrackingService],
    exports: [VersionTrackingService],
})
export class VersionTrackingModule { }