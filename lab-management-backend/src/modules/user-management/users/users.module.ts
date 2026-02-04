import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User, UserSchema } from './schemas/user.schema';
import { LabsModule } from '@modules/laboratories/labs/labs.module';
import { RolesModule } from '../roles/roles.module';
import {LabSettingsModule} from '@modules/laboratories/lab-settings/lab-settings.module';
import {MailerModule} from '@modules/notifications/mailer/mailer.module';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    LabsModule, // if lab is injected in UsersService
    RolesModule, // getting Roles
    LabSettingsModule, //getting Lab System
    MailerModule, //Email Verification
    TenantModule,

  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [
    UsersService,
    MongooseModule, // ✅ EXPORT THIS so AuthModule gets UserModel
  ],
})
export class UsersModule {}
