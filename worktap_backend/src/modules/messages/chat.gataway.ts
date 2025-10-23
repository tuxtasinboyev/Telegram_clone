import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SessionManager } from 'src/core/sesions/sesions.service';
import { MessagesService } from './messages.service';

@WebSocketGateway({ cors: true })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {

    @WebSocketServer() server: Server;

    constructor(
        private readonly messagesService: MessagesService,
        private readonly sessionManager: SessionManager,
    ) { }

    afterInit() {
        this.sessionManager.setServer(this.server);
        console.log('✅ WebSocket Gateway initialized');
    }

    handleConnection(client: Socket) {
        const { userId, deviceId } = client.handshake.query;
        if (typeof userId === 'string' && typeof deviceId === 'string') {
            this.sessionManager.registerConnection(userId, deviceId, client.id);

            // Boshqalarga broadcast
            this.server.emit('online-status', { userId, isOnline: true });

            // Faqat shu yangi clientga online users list
            const onlineUsers = this.sessionManager.getAllOnlineUsers();
            client.emit('online-users', onlineUsers);

            console.log(`👤 User ${userId} connected (device: ${deviceId})`);
        }
    }

    handleDisconnect(client: Socket) {
        const { userId, deviceId } = client.handshake.query;
        if (typeof userId === 'string' && typeof deviceId === 'string') {
            this.sessionManager.unregisterConnection(userId, deviceId, client.id);

            const isStillOnline = this.sessionManager.isUserConnected(userId);
            if (!isStillOnline) {
                this.server.emit('online-status', { userId, isOnline: false });
            }

            console.log(`👋 User ${userId} disconnected (device: ${deviceId})`);
        }
    }

    // ✅ CHANNEL/GROUP ga qo'shilish
    @SubscribeMessage('join_channel')
    handleJoinChannel(client: Socket, payload: { chatId: string; userId: string }) {
        const { chatId, userId } = payload;
        const { deviceId } = client.handshake.query;

        if (typeof deviceId === 'string') {
            client.join(chatId);
            this.sessionManager.joinRoom(userId, deviceId, chatId);

            console.log(`👥 User ${userId} joined channel ${chatId}`);

            client.to(chatId).emit('user_joined_channel', {
                userId,
                chatId,
                timestamp: new Date().toISOString()
            });
        }
    }

    // ✅ CHANNEL/GROUP dan chiqish
    @SubscribeMessage('leave_channel')
    handleLeaveChannel(client: Socket, payload: { chatId: string; userId: string }) {
        const { chatId, userId } = payload;
        const { deviceId } = client.handshake.query;

        if (typeof deviceId === 'string') {
            client.leave(chatId);
            this.sessionManager.leaveRoom(userId, deviceId, chatId);

            console.log(`👤 User ${userId} left channel ${chatId}`);

            client.to(chatId).emit('user_left_channel', {
                userId,
                chatId,
                timestamp: new Date().toISOString()
            });
        }
    }

    // ✅ Typing indicator
    @SubscribeMessage('typing')
    handleTyping(client: Socket, payload: { chatId: string; userId: string; receiverId?: string; isTyping: boolean }) {
        const { chatId, userId, receiverId, isTyping } = payload;

        if (receiverId) {
            // Direct chat
            this.sessionManager.emitToUser(receiverId, 'user-typing', {
                chatId,
                userId,
                isTyping
            });
        } else {
            // Channel/Group chat
            client.to(chatId).emit('user-typing', {
                chatId,
                userId,
                isTyping
            });
        }
    }

    // ❌ OLIB TASHLANDI - messages.service.ts endi o'zi broadcast qiladi
    // send-message handler kerak emas

    // ✅ A'zo qo'shish (Channel/Group uchun)
    @SubscribeMessage('member_added')
    handleMemberAdded(client: Socket, payload: { chatId: string; member: any }) {
        const { chatId, member } = payload;

        // Channel/Group'dagi barcha a'zolarga broadcast
        this.server.to(chatId).emit('member_added', {
            chatId,
            member,
            timestamp: new Date().toISOString()
        });

        console.log(`➕ New member added to ${chatId}: ${member.id}`);
    }

    // ✅ A'zo role'ni o'zgartirish
    @SubscribeMessage('member_role_updated')
    handleMemberRoleUpdated(client: Socket, payload: { chatId: string; memberId: string; role: string }) {
        const { chatId, memberId, role } = payload;

        // Channel/Group'dagi barcha a'zolarga broadcast
        this.server.to(chatId).emit('member_role_updated', {
            chatId,
            memberId,
            role,
            timestamp: new Date().toISOString()
        });

        console.log(`🔄 Member ${memberId} role updated to ${role} in ${chatId}`);
    }

    // ✅ Xabarni o'chirish
    @SubscribeMessage('delete_message')
    async handleDeleteMessage(client: Socket, payload: { messageId: string; chatId: string; userId: string; receiverId?: string }) {
        try {
            const { messageId, chatId, userId, receiverId } = payload;

            // DB'dan o'chirish
            // await this.messagesService.deleteMessage(messageId, userId);

            const isDirect = !!receiverId;

            if (isDirect) {
                // Private chat
                this.sessionManager.emitToUser(receiverId!, 'message_deleted', {
                    messageId,
                    chatId,
                    deletedBy: userId,
                    timestamp: new Date().toISOString()
                });
                this.sessionManager.emitToUser(userId, 'message_deleted', {
                    messageId,
                    chatId,
                    deletedBy: userId,
                    timestamp: new Date().toISOString()
                });
            } else {
                // Group/Channel
                this.server.to(chatId).emit('message_deleted', {
                    messageId,
                    chatId,
                    deletedBy: userId,
                    timestamp: new Date().toISOString()
                });
            }

            console.log(`🗑️ Message ${messageId} deleted from ${chatId}`);
        } catch (error) {
            console.error('❌ Delete message error:', error);
            client.emit('error', { message: 'Xabarni o\'chirishda xatolik' });
        }
    }

    // ✅ Xabarni tahrirlash
    @SubscribeMessage('edit_message')
    async handleEditMessage(client: Socket, payload: { messageId: string; chatId: string; newContent: string; userId: string; receiverId?: string }) {
        try {
            const { messageId, chatId, newContent, userId, receiverId } = payload;

            // DB'da yangilash
            // const updatedMessage = await this.messagesService.updateMessage(messageId, userId, newContent);

            const isDirect = !!receiverId;

            if (isDirect) {
                // Private chat
                this.sessionManager.emitToUser(receiverId!, 'message_edited', {
                    messageId,
                    chatId,
                    newContent,
                    editedBy: userId,
                    timestamp: new Date().toISOString()
                });
                this.sessionManager.emitToUser(userId, 'message_edited', {
                    messageId,
                    chatId,
                    newContent,
                    editedBy: userId,
                    timestamp: new Date().toISOString()
                });
            } else {
                // Group/Channel
                this.server.to(chatId).emit('message_edited', {
                    messageId,
                    chatId,
                    newContent,
                    editedBy: userId,
                    timestamp: new Date().toISOString()
                });
            }

            console.log(`✏️ Message ${messageId} edited in ${chatId}`);
        } catch (error) {
            console.error('❌ Edit message error:', error);
            client.emit('error', { message: 'Xabarni tahrirlashda xatolik' });
        }
    }

    // ✅ Xabarni o'qilgan deb belgilash
    @SubscribeMessage('mark_as_read')
    async handleMarkAsRead(client: Socket, payload: { messageId: string; chatId: string; userId: string; receiverId?: string }) {
        try {
            const { messageId, chatId, userId, receiverId } = payload;

            // DB'da o'qilgan deb belgilash
            // await this.messagesService.markAsRead(messageId, userId);

            const isDirect = !!receiverId;

            if (isDirect) {
                // Private chat - faqat yuboruvchiga xabar
                this.sessionManager.emitToUser(receiverId!, 'message_read', {
                    messageId,
                    chatId,
                    readBy: userId,
                    timestamp: new Date().toISOString()
                });
            } else {
                // Group/Channel - hamma ko'radi
                this.server.to(chatId).emit('message_read', {
                    messageId,
                    chatId,
                    readBy: userId,
                    timestamp: new Date().toISOString()
                });
            }

            console.log(`👁️ Message ${messageId} marked as read by ${userId}`);
        } catch (error) {
            console.error('❌ Mark as read error:', error);
        }
    }
}