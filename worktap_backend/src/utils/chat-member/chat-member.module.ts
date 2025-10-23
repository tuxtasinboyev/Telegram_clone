import { Module } from '@nestjs/common';
import { ChatMemberService } from './chat-member.service';

@Module({
  providers: [ChatMemberService],
  exports:[ChatMemberService]
})
export class ChatMemberModule {}
