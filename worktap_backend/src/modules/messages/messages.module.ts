import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { UsersModule } from 'src/utils/users/users.module';
import { ChatModules } from 'src/utils/chat/chat.module';
import { ConfigModule } from '@nestjs/config';
import { SesionsModule } from 'src/core/sesions/sesions.module';

@Module({
  imports:[DatabaseModule,UsersModule,ChatModules,ConfigModule,SesionsModule],
  providers: [MessagesService],
  controllers: [MessagesController],
  exports:[MessagesService]
})
export class MessagesModule {}
