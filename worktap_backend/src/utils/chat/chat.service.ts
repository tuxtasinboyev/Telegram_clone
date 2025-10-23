import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/config/database/database.service';

@Injectable()
export class ChatService {
    constructor(private readonly db: DatabaseService) { }

    async existsChat(id: string) {
        const chat = await this.db.chat.findUnique({
            where: { id },
            include: { members: true }
        });

        if (!chat) {
            throw new NotFoundException('Chat not found');
        }

        return chat;
    }

    async existsPublicChat(id: string) {
        const chat = await this.db.chat.findFirst({
            where: { id, isPublic: true },
        });

        if (!chat) {
            throw new NotFoundException('Public chat not found');
        }

        return chat;
    }
}
