import { Global, Module } from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { BlocklistModule } from './blocklist/blocklist.module';
import { ChatModules } from './chat/chat.module';
import { ChatMemberModule } from './chat-member/chat-member.module';
import { MessageService } from './message/message.service';
import { MessageModule } from './message/message.module';
import { MessageStatusModule } from './message-status/message-status.module';
@Global()
@Module({
    imports: [UsersModule, BlocklistModule, ChatModules, ChatMemberModule, MessageModule, MessageStatusModule],
    providers: [MessageService],
})
export class UtilsModule { }
