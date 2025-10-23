import { Module } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { VerificationController } from './verification.controller';
import { SmsService } from 'src/common/services/sms.service';
import { RedisModule } from 'src/config/redis/redis.module';
import { DatabaseModule } from 'src/config/database/database.module';
import { ConfigModules } from 'src/config/config.module';
import { CommonModule } from 'src/common/common.module';
import { UsersModule } from 'src/utils/users/users.module';

@Module({
  imports: [RedisModule, DatabaseModule,ConfigModules,CommonModule,UsersModule],
  providers: [VerificationService, SmsService],
  controllers: [VerificationController],
  exports: [VerificationService],
})
export class VerificationModule {}
