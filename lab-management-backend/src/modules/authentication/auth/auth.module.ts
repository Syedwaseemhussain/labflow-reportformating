import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '@modules/user-management/users/users.module';
import { JwtStrategy } from './jwt.strategy';
import { LabsModule } from '@modules/laboratories/labs/labs.module';


@Module({
  imports: [
    UsersModule, // ✅ KEEP this
    PassportModule,
    JwtModule.register({
      secret: 'superSecretKey',
            signOptions: { expiresIn: '7d' },
    }),
    LabsModule,
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
})
export class AuthModule {}
