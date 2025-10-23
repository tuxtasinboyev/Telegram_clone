import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Contact } from '@prisma/client';
import { DatabaseService } from 'src/config/database/database.service';
import { UsersService } from 'src/utils/users/users.service';

@Injectable()
export class ContactService {
    constructor(private prisma: DatabaseService, private userService: UsersService) { }
    async createContact(phone: string, userId: string): Promise<Contact> {
        
        const owner = await this.userService.ensureUserExistsById(userId);
        const contactUser = await this.userService.ensureUserExistsByPhone(phone);

        if (owner.id === contactUser.id) {
            throw new BadRequestException("You cannot add yourself as a contact");
        }

        let contact: Contact;

        try {
            contact = await this.prisma.contact.create({
                data: {
                    ownerId: owner.id,
                    contactId: contactUser.id
                }
            });
        } catch (error) {
            if (error.code === 'P2002') {
                throw new ConflictException('Contact already exists');
            }
            throw error;
        }

        const existingChat = await this.prisma.chat.findFirst({
            where: {
                type: 'PRIVATE',
                members: {
                    some: { userId: owner.id },
                },
                AND: {
                    members: {
                        some: { userId: contactUser.id },
                    },
                },
            },
        });

        if (!existingChat) {
            const chat = await this.prisma.chat.create({
                data: {
                    type: 'PRIVATE',
                    members: {
                        create: [
                            { userId: owner.id },
                            { userId: contactUser.id }
                        ]
                    }
                }
            });
        }

        return contact;
    }

    async getAllContact() {
        const contacts = await this.prisma.contact.findMany({
            include: {
                owner: {
                    select: {
                        id: true,
                        displayName: true,
                        phone: true,
                        username: true,
                        avatarUrl: true
                    }
                },
                contact: {
                    select: {
                        id: true,
                        displayName: true,
                        phone: true,
                        username: true,
                        avatarUrl: true
                    }
                }
            }
        });
        return contacts;
    }
    async getContactMe(userId: string): Promise<Contact[]> {
        await this.userService.ensureUserExistsById(userId);

        return this.prisma.contact.findMany({
            where: { ownerId: userId },
            include: {
                contact: { select: { id: true, displayName: true, phone: true, username: true, avatarUrl: true } },
                owner: { select: { id: true, displayName: true, phone: true, username: true, avatarUrl: true } }
            }
        });
    }
    async deleteContact(userId: string, contactId: string): Promise<Contact> {
        console.log(userId,contactId);
        const user1 = await this.userService.ensureUserExistsById(userId)
        const user2 = await this.userService.ensureUserExistsByPhone(contactId)
        
        const existingContact = await this.prisma.contact.findUnique({
            where: {
                ownerId_contactId: {
                    ownerId: user1.id,
                    contactId: user2.id,
                },
            },
        });

        if (!existingContact) {
            throw new NotFoundException('Contact not found');
        }

        const deletedContact = await this.prisma.contact.delete({
            where: {
                ownerId_contactId: {
                    ownerId: userId,
                    contactId: user2.id,
                },
            },
        });

        return deletedContact;
    }

}
