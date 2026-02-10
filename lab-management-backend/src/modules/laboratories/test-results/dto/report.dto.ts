import { Exclude, Expose, Type } from 'class-transformer';

class ParameterDto {
    @Expose()
    name: string;

    @Expose()
    group?: string;

    @Expose()
    value?: string;

    @Expose()
    unit?: string;

    @Expose()
    normalRange?: string;

    @Expose()
    remarks?: string;

    @Expose()
    valueType?: 'text' | 'number';
}

class AttachmentDto {
    @Expose()
    url: string;

    @Expose()
    type: 'image' | 'pdf';
}

@Exclude()
export class ReportDto {
    @Expose()
    _id: string;

    @Expose()
    testResultId?: string;

    @Expose()
    labId?: string;

    @Expose()
    patientTest?: any;

    @Expose()
    patient?: any;

    @Expose()
    test?: any;

    @Expose()
    reportedBy?: any;

    @Expose()
    testId: string;

    @Expose()
    testName: string;

    @Expose()
    testCategory?: string;

    @Expose()
    testType?: string;

    @Expose()
    patientTestId: string;

    @Expose()
    status: string;

    @Expose()
    paymentStatus?: string;

    @Expose()
    paidAmount?: number;

    @Expose()
    totalAmount?: number;

    @Expose()
    findings?: string;

    @Expose()
    printedOnly?: boolean;

    @Expose()
    @Type(() => ParameterDto)
    parameters?: ParameterDto[];

    @Expose()
    @Type(() => AttachmentDto)
    attachments?: AttachmentDto[];

    @Expose()
    createdAt: Date;

    @Expose()
    updatedAt: Date;
}
