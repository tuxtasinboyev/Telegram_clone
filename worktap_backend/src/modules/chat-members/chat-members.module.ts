import { Module } from '@nestjs/common';
import { ChatMembersService } from './chat-members.service';
import { ChatMembersController } from './chat-members.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { UtilsModule } from 'src/utils/utils.module';
import { SesionsModule } from 'src/core/sesions/sesions.module';
import { UsersModule } from 'src/utils/users/users.module';
import { ChatModules } from 'src/utils/chat/chat.module';

@Module({
  imports:[DatabaseModule,UsersModule,ChatModules,SesionsModule],
  providers: [ChatMembersService],
  controllers: [ChatMembersController]
})
export class ChatMembersModule {}
