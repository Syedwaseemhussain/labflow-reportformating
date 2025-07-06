// src/modules/access/access.module.ts

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AccessController } from './access.controller';
import { User, UserSchema } from '@/modules/user-management/users/schemas/user.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
  controllers: [AccessController],
})
export class AccessModule {}
