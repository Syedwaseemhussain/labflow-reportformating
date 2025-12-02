import { PartialType } from '@nestjs/mapped-types';
import { GenerateInvoiceDto } from './generate-invoice.dto';

export class UpdateBillingDto extends PartialType(GenerateInvoiceDto) {
  // ✅ labId ko update nahi kar sakte, isliye exclude karna hai
  // NestJS automatically partial banata hai
}