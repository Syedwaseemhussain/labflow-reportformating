// import { Injectable, Logger } from '@nestjs/common';
// import { InjectModel, InjectConnection } from '@nestjs/mongoose';
// import { Model, Types, Connection } from 'mongoose';
// import { LabUsage } from './schemas/lab-usage.schema';

// @Injectable()
// export class LabUsageService {
//     private readonly logger = new Logger(LabUsageService.name);

//     private readonly COLLECTIONS = [
//         { name: 'patients', field: 'labId' },
//         { name: 'patienttests', field: 'lab' },
//         { name: 'invoices', field: 'labId' },
//         { name: 'testresults', field: 'labId' },
//         { name: 'inventoryitems', field: 'labId' },
//         { name: 'labtests', field: 'labId' },
//         { name: 'labstaffdoctors', field: 'labId' },
//         { name: 'samplecollections', field: 'labId' },
//         { name: 'stockissues', field: 'labId' },
//     ];

//     constructor(
//         @InjectModel(LabUsage.name, 'labflow_admin')
//         private usageModel: Model<LabUsage>,

//         @InjectConnection()
//         private connection: Connection,
//     ) { }

//     async updateLabUsage(labId: string) {
//         const labObjectId = new Types.ObjectId(labId);

//         let totalBytes = 0;
//         let totalDocs = 0;

//         if (!this.connection.db) {
//             this.logger.error('Mongo connection not ready');
//             return;
//         }

//         for (const collName of this.COLLECTIONS) {
//             const coll = this.connection.db.collection(collName.name);

//             const result = await coll.aggregate([
//                 {
//                     $match: {
//                         [collName.field]: labObjectId
//                     }
//                 },
//                 {
//                     $group: {
//                         _id: null,
//                         docs: { $sum: 1 },
//                         size: { $sum: { $bsonSize: '$$ROOT' } }
//                     }
//                 }
//             ]).toArray();

//             if (result[0]) {
//                 totalDocs += result[0].docs;
//                 totalBytes += result[0].size;
//             }
//         }

//         const storageMB = +(totalBytes / (1024 * 1024)).toFixed(2);

//         await this.usageModel.updateOne(
//             { labId: labObjectId },
//             {
//                 $set: {
//                     totalDocuments: totalDocs,
//                     storageMB,
//                     calculatedAt: new Date()
//                 }
//             },
//             { upsert: true }
//         );

//         return { labId, totalDocs, storageMB };
//     }

//     // ✅ FIXED: Returns paginated data with total count
//     async getAllLabsUsage(
//         limit: number = 20,
//         skip: number = 0,
//         sortBy: string = 'storageMB',
//         sortOrder: 'asc' | 'desc' = 'desc'
//     ): Promise<{ data: any[]; total: number }> {
//         const sortDirection = sortOrder === 'desc' ? -1 : 1;

//         const [data, total] = await Promise.all([
//             this.usageModel
//                 .find()
//                 .sort({ [sortBy]: sortDirection })
//                 .skip(skip)
//                 .limit(limit)
//                 .lean(),
//             this.usageModel.countDocuments()
//         ]);

//         return { data, total };
//     }

//     // ✅ NEW: Update all labs
//     async updateAllLabsUsage() {
//         this.logger.log('🔄 Updating all labs usage...');

//         if (!this.connection?.db) {
//             this.logger.error('Database connection not available');
//             throw new Error('Database connection not available');
//         }

//         const labs = await this.connection.db
//             .collection('labs')
//             .find({}, { projection: { _id: 1 } })
//             .toArray();

//         let updated = 0;
//         let failed = 0;

//         for (const lab of labs) {
//             try {
//                 await this.updateLabUsage(lab._id.toString());
//                 updated++;
//             } catch (error) {
//                 failed++;
//                 this.logger.error(`Failed to update lab ${lab._id}: ${error.message}`);
//             }

//             if (updated % 50 === 0) {
//                 this.logger.log(`Progress: ${updated}/${labs.length} labs updated`);
//             }
//         }

//         this.logger.log(`✅ Update complete: ${updated} updated, ${failed} failed`);
//         return { total: labs.length, updated, failed };
//     }

//     async getLabUsage(labId: string) {
//         return this.usageModel
//             .findOne({ labId: new Types.ObjectId(labId) })
//             .lean();
//     }

//     async getTotalPlatformStorage() {
//         const result = await this.usageModel.aggregate([
//             { $group: { _id: null, total: { $sum: '$storageMB' } } }
//         ]);

//         const totalMB = result[0]?.total || 0;
//         return {
//             totalStorageMB: totalMB,
//             totalStorageGB: +(totalMB / 1024).toFixed(2)
//         };
//     }

//     async getRealTimeLabUsage(labId: string) {
//         const labObjectId = new Types.ObjectId(labId);

//         // ✅ Use imported DTO
//         const collections: CollectionUsageDto[] = [];

//         let totalBytes = 0;
//         let totalDocs = 0;

//         for (const collName of this.COLLECTIONS) {
//             const coll = this.connection.db.collection(collName.name);

//             const result = await coll.aggregate([
//                 { $match: { [collName.field]: labObjectId } },
//                 {
//                     $group: {
//                         _id: null,
//                         docs: { $sum: 1 },
//                         size: { $sum: { $bsonSize: '$$ROOT' } }
//                     }
//                 }
//             ]).toArray();

//             const stats = result[0];
//             if (stats) {
//                 totalDocs += stats.docs;
//                 totalBytes += stats.size;

//                 collections.push({
//                     name: collName.name,
//                     documents: stats.docs,
//                     sizeMB: +(stats.size / (1024 * 1024)).toFixed(2)
//                 });
//             }
//         }

//         return {
//             labId,
//             totalDocuments: totalDocs,
//             storageMB: +(totalBytes / (1024 * 1024)).toFixed(2),
//             calculatedAt: new Date(),
//             collections
//         };
//     }
// }