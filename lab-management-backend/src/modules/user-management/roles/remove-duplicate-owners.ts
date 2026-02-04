import { Role, RoleDocument } from './schemas/role.schema';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { Types } from 'mongoose';

// Manually create a Mongoose model from the schema
import { getModelToken } from '@nestjs/mongoose';

async function removeDuplicateOwnerRoles() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const RoleModel = app.get<Model<RoleDocument>>(getModelToken('Role'));

  //console.log('🔍 Finding duplicate Owner roles per lab...');

  const ownerRoles = await RoleModel.find({ name: 'Owner' }).lean();
  const groupedByLab: Record<string, any[]> = {};

  for (const role of ownerRoles) {
    if (!role.lab) continue; // ⛔ skip roles with no lab

    const labId = (role.lab as Types.ObjectId).toString();

    if (!groupedByLab[labId]) groupedByLab[labId] = [];
    groupedByLab[labId].push(role);
  }


  let deletedCount = 0;

  for (const [labId, roles] of Object.entries(groupedByLab)) {
    if (roles.length > 1) {
     roles.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // newest first
     const toDelete = roles.slice(1); // delete all except newest one


      const idsToDelete = toDelete.map(r => r._id);
      await RoleModel.deleteMany({ _id: { $in: idsToDelete } });
      deletedCount += idsToDelete.length;
    }
  }

  //console.log(`✅ Cleanup complete. Removed ${deletedCount} duplicate Owner role(s).`);
  await app.close();
}

removeDuplicateOwnerRoles();
