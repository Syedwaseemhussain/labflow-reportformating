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

    constructor(data: any) {
        this.labId = String(data.labId);
        this.totalDocuments = data.totalDocuments ?? 0;
        this.storageMB = data.storageMB ?? 0;
        this.calculatedAt = data.calculatedAt;
    }
}

export class LabUsageDetailResponseDto extends LabUsageResponseDto {
    collections?: CollectionUsageDto[];
    source: 'snapshot' | 'real-time';

    constructor(data: any) {
        super(data);
        this.collections = data.collections;
        this.source = data.source || 'snapshot';
    }
}
