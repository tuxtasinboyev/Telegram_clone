import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatType, MemberRole } from '@prisma/client';
import { findPrivateChat } from 'src/common/types/api.query';
import { urlGenerator } from 'src/common/types/generator.types';
import { DatabaseService } from 'src/config/database/database.service';
import { ChatService } from 'src/utils/chat/chat.service';
import { UsersService } from 'src/utils/users/users.service';
import { CreateChatDto } from './dto/create.chat.dto';
import { UpdateChatDto } from './dto/update.chat.dto';

@Injectable()
export class ChatServices {
    constructor(
        private readonly db: DatabaseService,
        private chat: ChatService,
        private userService: UsersService,
        private config: ConfigService,
    ) { }


    async createChat(data: CreateChatDto, userId: string, photoUrl?: string) {
        await this.userService.ensureUserExistsById(userId);

        let photo: string | undefined;
        if (photoUrl) {
            photo = urlGenerator(this.config, photoUrl);
        }
        console.log(data);


        if (data.type === ChatType.PRIVATE) {
            if (!data.members || data.members.length !== 1) {
                throw new BadRequestException('PRIVATE chat uchun faqat bitta boshqa foydalanuvchi kerak');
            }

            const members = [userId, data.members[0]];

            const existing = await findPrivateChat(this.db, members[0], members[1]);
            if (existing) return existing;

            return this.db.chat.create({
                data: {
                    type: ChatType.PRIVATE,
                    isPublic: false,
                    members: {
                        create: members.map((id) => ({
                            userId: id,
                            role: MemberRole.MEMBER,
                        })),
                    },
                },
                include: { members: true },
            });
        }

        if (!data.title) {
            throw new BadRequestException('GROUP yoki CHANNEL uchun title shart');
        }

        const uniqueMemberIds = new Set([...(data.members ?? []), userId]);

        const membersToCreate = Array.from(uniqueMemberIds).map((id) => ({
            userId: id,
            role: id === userId ? MemberRole.OWNER : MemberRole.MEMBER,
        }));

        return this.db.chat.create({
            data: {
                type: data.type,
                title: data.title,
                description: data.description,
                photoUrl: photo,
                isPublic: data.isPublic ?? false,
                createdById: userId,
                members: { create: membersToCreate },
            },
            include: { members: true },
        });
    }
    async createSaveMessageChat(userId: string) {
        await this.userService.ensureUserExistsById(userId)
        const create = await this.db.chat.create({
            data: {
                type: ChatType.PRIVATE,
                title: "SaveMessage",
                description: 'bu oddiy save massege',
                photoUrl: 'https://f4.bcbits.com/img/a0635433696_5.jpg',
                isPublic: false,
                createdById: userId,
                members: {
                    create: {
                        role: 'ADMIN',
                        userId: userId
                    }
                },
            }
        })
        return create
    }


    async getChatById(chatId: string, userId: string) {
        const chat = await this.db.chat.findUnique({
            where: { id: chatId },
            include: { members: true },
        });

        if (!chat) throw new NotFoundException('Chat topilmadi');

        if (chat.type === ChatType.PRIVATE) {
            const isMember = chat.members.some(m => m.userId === userId);
            if (!isMember) throw new ForbiddenException('Siz bu chatga kira olmaysiz');
        }

        return chat;
    }

    async getAllChatsForUser(userId: string) {
        // console.log(userId);

        await this.userService.ensureUserExistsById(userId)
        const data = await this.db.chat.findMany({
            where: {
                members: {
                    some: {
                        userId: userId
                    }
                }
            },
            include: {
                members: {
                    include: {
                        user: true
                    }
                },
            },
            orderBy: {
                update_at: 'desc'
            }
        })
        return data
    }

    async updateChat(
        chatId: string,
        userId: string,
        updates: UpdateChatDto,
        photoUrl?: string
    ) {
        const chat = await this.chat.existsChat(chatId);
        await this.userService.ensureUserExistsById(userId);

        const isOwner = chat.members.some(
            (m) => m.userId === userId && m.role === MemberRole.OWNER
        );
        if (!isOwner) throw new ForbiddenException('Faqat OWNER chatni tahrirlashi mumkin');

        if (chat.type === ChatType.PRIVATE) {
            throw new ForbiddenException('PRIVATE chatni tahrirlash mumkin emas');
        }

        const photo = photoUrl ? urlGenerator(this.config, photoUrl) : chat.photoUrl;

        return this.db.chat.update({
            where: { id: chatId },
            data: {
                ...(updates.title !== undefined ? { title: updates.title } : {}),
                ...(updates.description !== undefined ? { description: updates.description } : {}),
                ...(updates.isPublic !== undefined ? { isPublic: updates.isPublic } : {}),
                photoUrl: photo,
            },
            include: { members: true },
        });
    }

    async deleteChat(chatId: string, userId: string) {
        const chat = await this.chat.existsChat(chatId);
        await this.userService.ensureUserExistsById(userId);

        const isOwner = chat.members.some(
            m => m.userId === userId && m.role === MemberRole.OWNER
        );
        if (!isOwner) throw new ForbiddenException('Faqat OWNER chatni o‘chirishi mumkin');

        if (chat.type === ChatType.PRIVATE) {
            throw new ForbiddenException('PRIVATE chatni o‘chirish mumkin emas');
        }

        await this.db.$transaction([
            this.db.chat.delete({ where: { id: chatId } }),
        ]);

        return { message: 'Chat muvaffaqiyatli o‘chirildi' };
    }

}
