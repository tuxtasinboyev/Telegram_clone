import { Module } from '@nestjs/common';
import { ChatServices } from './chat.service';
import { ChatController } from './chat.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { UsersModule } from 'src/utils/users/users.module';
import { ChatModules } from 'src/utils/chat/chat.module';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from 'src/common/common.module';
import { GuardModule } from 'src/common/guard/guard.module';

@Module({
  imports:[DatabaseModule,UsersModule,ChatModules,ConfigModule,GuardModule],
  providers: [ChatServices],
  controllers: [ChatController]
})
export class ChatModule {}
