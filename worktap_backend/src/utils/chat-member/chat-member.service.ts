import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/config/database/database.service';

@Injectable()
export class ChatMemberService {
    constructor(private readonly db: DatabaseService) { }

    async existsChatMember(id: string) {
        const chatMember = await this.db.chatMember.findUnique({
            where: { id },
        });

        if (!chatMember) {
            throw new NotFoundException('Chat member not found');
        }

        return chatMember;
    }

    async existsChatMemberByUser(chatId: string, userId: string) {
        const chatMember = await this.db.chatMember.findUnique({
            where: {
                chatId_userId: { chatId, userId },
            },
        });

        if (!chatMember) {
            throw new NotFoundException('User is not a member of this chat');
        }

        return chatMember;
    }
}
