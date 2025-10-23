import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/config/database/database.service';

@Injectable()
export class MessageStatusService {
    constructor(private readonly db: DatabaseService) { }

    async existsMessageStatus(messageId: string, userId: string) {
        const status = await this.db.messageStatus.findUnique({
            where: {
                messageId_userId: { messageId, userId },
            },
        });

        if (!status) throw new NotFoundException('Message status not found');
        return status;
    }
}
