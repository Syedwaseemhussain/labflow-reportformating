// src/modules/user-management/roles/backfill-default-roles.ts

import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { Lab, LabDocument } from '@/modules/laboratories/labs/schemas/labs.schema';
import { DEFAULT_ROLES } from './default-roles';

async function backfillRoles() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const roleModel = app.get<Model<RoleDocument>>(getModelToken(Role.name));
  const labModel = app.get<Model<LabDocument>>(getModelToken(Lab.name));

  const labs = await labModel.find();

  for (const lab of labs) {
    for (const role of DEFAULT_ROLES) {
      const exists = await roleModel.findOne({ name: role.name, lab: lab._id });
      if (!exists) {
        await roleModel.create({ ...role, lab: lab._id });
        console.log(`✅ Created role "${role.name}" for lab ${lab.name}`);
      }
    }
  }

  await app.close();
  console.log('🎉 Backfill complete.');
}

backfillRoles();
