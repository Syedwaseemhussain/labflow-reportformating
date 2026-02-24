import { Types } from 'mongoose';

export interface CollectionUsageDto {
    name: string;
    documents: number;
    sizeMB: number;
}

export class LabUsageResponseDto {
    labId: string;
    totalDocuments: number;
    storageMB: number;
    calculatedAt: Date;

    constructor(data: {
        labId: string;
        totalDocuments: number;
        storageMB: number;
        calculatedAt: Date;
    }) {
        this.labId = data.labId;
        this.totalDocuments = data.totalDocuments;
        this.storageMB = data.storageMB;
        this.calculatedAt = data.calculatedAt;
    }
}

export class LabUsageDetailResponseDto extends LabUsageResponseDto {
    collections?: CollectionUsageDto[];
    source: 'snapshot' | 'real-time';
}