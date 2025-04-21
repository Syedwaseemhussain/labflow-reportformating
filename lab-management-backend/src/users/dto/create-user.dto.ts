import { IsEmail, IsNotEmpty, MinLength, IsMobilePhone } from 'class-validator';


export class CreateUserDto {
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;

  @IsNotEmpty()
  @IsMobilePhone('en-PK', {}, { message: 'Invalid Pakistani mobile number' })
  mobile: string;

  @IsNotEmpty()
  labName: string;
}
