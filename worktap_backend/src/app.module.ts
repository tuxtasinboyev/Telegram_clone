import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CommonModule } from './common/common.module';
import { ConfigModules } from './config/config.module';
import { JwtServices } from './config/jwt/jwt.service';
import { CoreModule } from './core/core.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModules } from './modules/users/users.module';
import { UtilsModule } from './utils/utils.module';
import { BlockListModule } from './modules/block-list/block-list.module';
import { ChatModule } from './modules/chat/chat.module';
import { ChatMembersModule } from './modules/chat-members/chat-members.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ChatGateway } from './modules/messages/chat.gataway';
import { ContactModule } from './modules/contact/contact.module';

@Module({
  imports: [CoreModule, ConfigModules, CommonModule, UtilsModule, JwtModule.register({}), AuthModule, UsersModules,BlockListModule, ChatModule, ChatMembersModule, MessagesModule, ContactModule],
  providers: [JwtServices, ChatGateway],
})
export class AppModule { }
