// src/modules/authentication/auth/session.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionService } from './session.service';
import {
    RefreshSession,
    RefreshSessionSchema,
} from '../schemas/refresh-session.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: RefreshSession.name, schema: RefreshSessionSchema },
        ]),
    ],
    providers: [SessionService],
    exports: [SessionService], // ✅ VERY IMPORTANT
})
export class SessionModule { }
