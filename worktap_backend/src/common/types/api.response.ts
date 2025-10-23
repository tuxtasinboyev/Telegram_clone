export const userGetResponse = () => (
    {
        status: 200,
        description: 'Foydalanuvchi topildi',
        schema: {
            type: 'object',
            properties: {
                id: { type: 'string' },
                phone: { type: 'string' },
                username: { type: 'string', nullable: true },
                displayName: { type: 'string', nullable: true },
                bio: { type: 'string', nullable: true },
                avatarUrl: { type: 'string', nullable: true },
                role: { type: 'string', enum: ['USER', 'ADMIN', 'SUPERADMIN'] },
                isActive: { type: 'boolean' },
                createdAt: { type: 'string', format: 'date-time' },
                lastSeen: { type: 'string', format: 'date-time', nullable: true },
                messages: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string' },
                            contentText: { type: 'string', nullable: true },
                            contentType: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                        },
                    },
                },
                contacts: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string' },
                            contactUserId: { type: 'string' },
                            alias: { type: 'string', nullable: true },
                        },
                    },
                },
                blockedUsers: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            blockedId: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                        },
                    },
                },
            },
        },
    }
)
export const userGetResponseByUsername = () => (
    {
        status: 200,
        description: 'Foydalanuvchi topildi',
        schema: {
            type: 'object',
            properties: {
                username: { type: 'string' },
                phone: { type: 'string' },
                id: { type: 'string' },
                displayName: { type: 'string', nullable: true },
                bio: { type: 'string', nullable: true },
                avatarUrl: { type: 'string', nullable: true },
                role: { type: 'string', enum: ['USER', 'ADMIN', 'SUPERADMIN'] },
                isActive: { type: 'boolean' },
                createdAt: { type: 'string', format: 'date-time' },
                lastSeen: { type: 'string', format: 'date-time', nullable: true },
                messages: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string' },
                            contentText: { type: 'string', nullable: true },
                            contentType: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                        },
                    },
                },
                contacts: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string' },
                            contactUserId: { type: 'string' },
                            alias: { type: 'string', nullable: true },
                        },
                    },
                },
                blockedUsers: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            blockedId: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                        },
                    },
                },
            },
        },
    }
)
export const getMessages = {
    status: 200,
    description: 'List of messages for the given chatId',
    schema: {
        type: 'array',
        items: {
            type: 'object',
            properties: {
                id: { type: 'string' },
                chatId: { type: 'string' },
                contentText: { type: 'string', nullable: true },
                createdAt: { type: 'string', format: 'date-time' },
                attachments: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string' },
                            url: { type: 'string' },
                            type: { type: 'string' },
                        },
                    },
                },
                sender: {
                    type: 'object',
                    properties: {
                        id: { type: 'string' },
                        displayName: { type: 'string' },
                        username: { type: 'string' },
                        avatarUrl: { type: 'string' },
                    },
                },
            },
        },
    },
}
export const createChat={
        status: 201,
        description: 'SaveMessage chat muvaffaqiyatli yaratildi',
        schema: {
            example: {
                id: 'clz1xk9fk0000sx0a9s2t7y8c',
                type: 'PRIVATE',
                title: 'SaveMessage',
                description: 'bu oddiy save massege',
                isPublic: false,
                createdById: 'clz1w5rkd0000sx0a7b1t3f8b',
                members: [
                    {
                        userId: 'clz1w5rkd0000sx0a7b1t3f8b',
                        role: 'ADMIN'
                    }
                ]
            }
        }
    }