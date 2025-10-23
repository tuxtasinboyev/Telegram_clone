import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/config/database/database.service';

@Injectable()
export class BlocklistService {
    constructor(private readonly prisma: DatabaseService) { }

    async existsBlockList(id: string) {
        const blockList = await this.prisma.blockList.findUnique({
            where: { id },
        });

        if (!blockList) {
            throw new NotFoundException('BlockList not found');
        }

        return blockList;
    }

    async existsBlocker(blockerId: string) {
        const blockLists = await this.prisma.blockList.findMany({
            where: { blockerId },
        });

        if (blockLists.length === 0) {
            throw new NotFoundException("This blocker doesn't have any block records");
        }

        return blockLists;
    }

    async existsBlockRelation(blockerId: string, blockedId: string) {
        const blockRelation = await this.prisma.blockList.findUnique({
            where: { blockerId_blockedId: { blockerId, blockedId } }
        });

        if (!blockRelation) {
            throw new NotFoundException('This block relation not found');
        }

        return blockRelation;
    }
}
