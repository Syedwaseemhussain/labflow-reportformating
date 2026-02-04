import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';
import { SharedAuthModule } from '@/shared/common/shared-auth.module';

@Module({

  imports: [
    SharedAuthModule, // 🔥 THIS IS REQUIRED
  ],
  controllers: [UploadController],
})
export class UploadModule { }
