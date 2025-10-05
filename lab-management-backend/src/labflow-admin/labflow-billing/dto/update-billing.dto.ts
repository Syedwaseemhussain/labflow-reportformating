import { PartialType } from '@nestjs/mapped-types';
import { CreateBillingDto } from './create-billing.dto';

export class UpdateBillingDto extends PartialType(CreateBillingDto) {
  // ✅ labId ko update nahi kar sakte, isliye exclude karna hai
  // NestJS automatically partial banata hai
}