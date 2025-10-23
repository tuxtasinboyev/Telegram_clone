import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { getAllMessageApiBody } from 'src/common/types/api.body.types';
import { getMymtype } from 'src/common/types/filter.file.types';
import { urlGenerator } from 'src/common/types/generator.types';
import { DatabaseService } from 'src/config/database/database.service';
import { SessionManager } from 'src/core/sesions/sesions.service';
import { ChatService } from 'src/utils/chat/chat.service';
import { UsersService } from 'src/utils/users/users.service';
import { CreateMessageDto } from './dto/message.dto';

@Injectable()
export class MessagesService {
    constructor(
        private prisma: DatabaseService,
        private userService: UsersService,
        private chatService: ChatService,
        private config: ConfigService,
        private sessionManager: SessionManager, // ✅ Qo'shamiz
    ) { }

    async createMessage(
        senderId: string,
        data: CreateMessageDto,
        receiverId?: string | null,
        files?: string[],
    ) {
        await this.userService.ensureUserExistsById(senderId);
        if (receiverId) await this.userService.ensureUserExistsById(receiverId);

        const chat = await this.chatService.existsChat(data.chatId);
        if (chat.type === 'PRIVATE' && !receiverId) {
            throw new BadRequestException('must provide receiverId for private chat');
        }

        const lastMessage = await this.prisma.message.findFirst({
            where: { chatId: data.chatId },
            orderBy: { sequence: 'desc' },
        });
        const sequence = lastMessage ? lastMessage.sequence + 1 : 1;

        const attachmentsData: { fileUrl: string; fileType: string }[] = [];
        if (files && files.length > 0) {
            attachmentsData.push(
                ...files.map(file => ({
                    fileUrl: urlGenerator(this.config, file),
                    fileType: getMymtype(file),
                }))
            );
        }

        const message = await this.prisma.message.create({
            data: {
                chatId: data.chatId,
                senderId,
                receiverId: receiverId || null,
                contentText: data.contentText || null,
                sequence,
                attachments: {
                    create: attachmentsData,
                },
            },
            include: {
                attachments: true,
                sender: {
                    select: {
                        id: true,
                        displayName: true,
                        username: true,
                        avatarUrl: true,
                    }
                },
                receiver: {
                    select: {
                        id: true,
                        displayName: true,
                        username: true,
                        avatarUrl: true,
                    }
                },
            },
        });

        console.log('✅ Message saved to DB:', message.id);

        // ✅ SOCKET orqali real-time yuborish
        const isDirect = !!receiverId;

        if (isDirect) {
            // Private chat
            this.sessionManager.emitToUser(receiverId!, 'new-message', message);
            this.sessionManager.emitToUser(senderId, 'new-message', message);
            console.log(`💬 Direct message sent via socket from ${senderId} to ${receiverId}`);
        } else {
            // Group/Channel chat
            this.sessionManager.emitToRoom(data.chatId, 'new-message', message);
            console.log(`📢 Channel message sent via socket in ${data.chatId}`);
        }

        return message;
    }
    async createMessageForSaveMessage(
        senderId: string,
        data: CreateMessageDto,
        files?: string[]
    ) {
        await this.userService.ensureUserExistsById(senderId)
        await this.chatService.existsChat(data.chatId)



        const lastMessage = await this.prisma.message.findFirst({
            where: { chatId: data.chatId },
            orderBy: { sequence: 'desc' },
        });
        const sequence = lastMessage ? lastMessage.sequence + 1 : 1;

        const attachmentsData: { fileUrl: string; fileType: string }[] = [];
        if (files && files.length > 0) {
            attachmentsData.push(
                ...files.map(file => ({
                    fileUrl: urlGenerator(this.config, file),
                    fileType: getMymtype(file),
                }))
            );
        }


        const message = await this.prisma.message.create({
            data: {
                chatId: data.chatId,
                senderId,
                receiverId: senderId || null,
                contentText: data.contentText || null,
                sequence,
                attachments: {
                    create: attachmentsData,
                },
            },
            include: {
                attachments: true,
                sender: {
                    select: {
                        id: true,
                        displayName: true,
                        username: true,
                        avatarUrl: true,
                    }
                },
                receiver: {
                    select: {
                        id: true,
                        displayName: true,
                        username: true,
                        avatarUrl: true,
                    }
                },
            },
        });
        return message

    }

    async getAllMessage(userId: string) {
        await this.userService.ensureUserExistsById(userId);
        return this.prisma.message.findMany(getAllMessageApiBody(userId));
    }

    async getAllMessageByChatId(chatId: string) {
        await this.chatService.existsChat(chatId);
        return this.prisma.message.findMany({
            where: {
                chatId: chatId
            },
            include: {
                attachments: true,
                sender: {
                    select: {
                        id: true,
                        displayName: true,
                        username: true,
                        avatarUrl: true
                    }
                }
            },
            orderBy: {
                createdAt: Prisma.SortOrder.asc // ✅ asc ga o'zgartirdim
            }
        });
    }

    async deleteMessage(userId: string, receiverId: string) {
        const user1 = await this.userService.ensureUserExistsById(userId);
        const user2 = await this.userService.ensureUserExistsById(receiverId);

        const messages = await this.prisma.message.findMany({
            where: {
                senderId: user1.id,
                receiverId: user2.id,
            },
        });

        if (!messages.length) {
            throw new NotFoundException('No messages found between these users');
        }

        const deletedMessages = await this.prisma.message.deleteMany({
            where: {
                senderId: userId,
                receiverId: receiverId,
            },
        });

        return { deletedCount: deletedMessages.count };
    }
}