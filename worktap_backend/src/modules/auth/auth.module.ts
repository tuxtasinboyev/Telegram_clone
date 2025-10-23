import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { VerificationModule } from 'src/modules/auth/verification/verification.module';
import { DatabaseModule } from 'src/config/database/database.module';
import { UsersModule } from 'src/utils/users/users.module';

@Module({
  imports: [
    DatabaseModule,
    VerificationModule,
    UsersModule,
    JwtModule
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
