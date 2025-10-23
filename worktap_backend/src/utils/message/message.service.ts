import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/config/database/database.service';

@Injectable()
export class MessageService {
    constructor(private readonly db: DatabaseService) { }

    async existsMessage(id: string) {
        const message = await this.db.message.findUnique({ where: { id } });
        if (!message) throw new NotFoundException('Message not found');
        return message;
    }


    async existsChat(chatId: string) {
        const chat = await this.db.chat.findUnique({ where: { id: chatId } });
        if (!chat) throw new NotFoundException('Chat not found');
        return chat;
    }


    async existsSender(userId: string) {
        const user = await this.db.user.findUnique({ where: { id: userId } });
        if (!user) throw new NotFoundException('Sender (User) not found');
        return user;
    }


    async existsReplyMessage(replyId: string) {
        const reply = await this.db.message.findUnique({ where: { id: replyId } });
        if (!reply) throw new NotFoundException('Reply message not found');
        return reply;
    }

    async existsForwardMessage(forwardId: string) {
        const forward = await this.db.message.findUnique({ where: { id: forwardId } });
        if (!forward) throw new NotFoundException('Forwarded message not found');
        return forward;
    }
}
