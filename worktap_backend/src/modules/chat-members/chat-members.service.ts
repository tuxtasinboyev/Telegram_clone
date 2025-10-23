import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { MemberRole } from '@prisma/client';
import { createChatMember, getChatMember } from 'src/common/types/api.query';
import { DatabaseService } from 'src/config/database/database.service';
import { SessionManager } from 'src/core/sesions/sesions.service';
import { ChatService } from 'src/utils/chat/chat.service';
import { UsersService } from 'src/utils/users/users.service';
import { CreateChatMemberDto } from './dto/create-chat-member.dto';

@Injectable()
export class ChatMembersService {
    constructor(
        private prisma: DatabaseService,
        private userService: UsersService,
        private chatService: ChatService,
        private sessionManager: SessionManager,
    ) { }

    /**
     * Chatga yangi a’zo qo‘shish
     */
    async addChatMember(data: CreateChatMemberDto, phone: string, userId: string) {
        console.log("chatMember",userId)
        const chat = await this.chatService.existsChat(data.chatId);
        if (!chat) throw new NotFoundException('Chat topilmadi');

        const targetUser = await this.userService.ensureUserExistsByPhone(phone);
        const currentUser = await this.userService.ensureUserExistsById(userId);

        if (targetUser.id === userId) {
            throw new BadRequestException('O‘zingizni o‘zingiz qo‘sha olmaysiz!');
        }

        if (chat.type === 'PRIVATE') {
            throw new BadRequestException('PRIVATE chatga boshqa a’zo qo‘shib bo‘lmaydi');
        }

        if (data.role === MemberRole.OWNER) {
            throw new BadRequestException('OWNER rolini yangi a’zoga berib bo‘lmaydi');
        }

        const alreadyMember = await this.prisma.chatMember.findUnique({
            where: { chatId_userId: { chatId: chat.id, userId: targetUser.id } },
        });

        if (alreadyMember) {
            throw new BadRequestException('Foydalanuvchi allaqachon chat a’zosi');
        }

        const chatMember = await this.prisma.chatMember.create(createChatMember(chat, targetUser, data));

        // 🔔 WebSocket event
        this.sessionManager.emitToRoom(chat.id, 'chat:memberAdded', {
            chatId: chat.id,
            member: chatMember.user,
        });

        return chatMember;
    }

    /**
     * Chat a’zosining rolini yangilash
     */
    async updateChatMember(chatId: string, memberId: string, role: MemberRole,) {
        const chat = await this.chatService.existsChat(chatId);
        if (!chat) throw new NotFoundException('Chat topilmadi');

        const member = await this.prisma.chatMember.findUnique({
            where: { chatId_userId: { chatId, userId: memberId } },
        });

        if (!member) throw new NotFoundException('A’zo topilmadi');

        if (role === MemberRole.OWNER) {
            throw new BadRequestException('OWNER rolini berib bo‘lmaydi');
        }

        const updated = await this.prisma.chatMember.update({
            where: { chatId_userId: { chatId, userId: memberId } },
            data: { role },
        });

        // 🔔 WebSocket event
        this.sessionManager.emitToRoom(chatId, 'chat:memberUpdated', {
            chatId,
            userId: memberId,
            newRole: role,
        });

        return updated;
    }

    /**
     * Chatdan a’zoni chiqarib yuborish
     */
    async removeChatMember(chatId: string, memberId: string,) {
        const chat = await this.chatService.existsChat(chatId);
        if (!chat) throw new NotFoundException('Chat topilmadi');

        const member = await this.prisma.chatMember.findUnique({
            where: { chatId_userId: { chatId, userId: memberId } },
        });

        if (!member) throw new NotFoundException('A’zo topilmadi');

        if (member.role === MemberRole.OWNER) {
            throw new ForbiddenException('OWNER ni o‘chirish mumkin emas');
        }

        await this.prisma.chatMember.delete({
            where: { chatId_userId: { chatId, userId: memberId } },
        });

        // 🔔 WebSocket event
        this.sessionManager.emitToRoom(chatId, 'chat:memberRemoved', {
            chatId,
            userId: memberId,
        });

        return { success: true };
    }

    /**
     * Chatdagi barcha a’zolarni olish
     */
    async getChatMembers(chatId: string) {
        const members = await this.prisma.chatMember.findMany(getChatMember(chatId));

        return members;
    }

    /**
     * Foydalanuvchining barcha chatlarini olish
     */
    async getUserChats(userId: string) {
        await this.userService.ensureUserExistsById(userId)
        return this.prisma.chatMember.findMany({
            where: { userId },
            include: { chat: true },
        });
    }
}
