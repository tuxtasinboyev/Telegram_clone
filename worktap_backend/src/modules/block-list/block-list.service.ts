import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/config/database/database.service';
import { BlocklistService } from 'src/utils/blocklist/blocklist.service';

@Injectable()
export class BlocklistActionsService {
    constructor(
        private readonly prisma: DatabaseService,
        private readonly blocklistService: BlocklistService,
    ) { }

    async blockUser(blockerId: string, blockedId: string) {
        if (blockerId === blockedId) {
            throw new BadRequestException("O‘zingni o‘zing bloklab bo‘lmaydi");
        }

        const exists = await this.prisma.blockList.findUnique({
            where: { blockerId_blockedId: { blockerId, blockedId } },
        });

        if (exists) {
            throw new ConflictException('Bu foydalanuvchi allaqachon bloklangan');
        }

        return this.prisma.blockList.create({
            data: { blockerId, blockedId },
        });
    }

    async unblockUser(blockerId: string, blockedId: string) {
        await this.blocklistService.existsBlockRelation(blockerId, blockedId);

        await this.prisma.blockList.delete({
            where: { blockerId_blockedId: { blockerId, blockedId } },
        });

        return { message: 'Foydalanuvchi blokdan chiqarildi' };
    }

    async getBlockedUsers(blockerId: string) {
        await this.blocklistService.existsBlocker(blockerId);

        return this.prisma.blockList.findMany({
            where: { blockerId },
            include: { blocked: true },
        });
    }

    async getWhoBlockedMe(blockedId: string) {
        const result = await this.prisma.blockList.findMany({
            where: { blockedId },
            include: { blocker: true },
        });

        if (result.length === 0) {
            throw new BadRequestException('Sizni hali hech kim bloklamagan');
        }

        return result;
    }
}
