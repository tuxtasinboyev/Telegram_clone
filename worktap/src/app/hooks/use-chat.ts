"use client"

import { useEffect, useState, useCallback } from "react"
import { getSocket, initializeSocket } from "../lib/socket"
import { api } from "../lib/api"
import type { Message, SendMessagePayload } from "@/utils/helper"
import { v4 as uuidv4 } from "uuid"

export const useChat = (userId: string, chatId: string, receiverId?: string) => {
    const [messages, setMessages] = useState<Message[]>([])
    const [loading, setLoading] = useState(true)
    const [connected, setConnected] = useState(false)
    const [isTyping, setIsTyping] = useState(false)
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set())
    const messageIdsRef = useState(() => new Set<string>())[0]; // ✅ Dublikatlar uchun

    const clearMessages = () => {
        setMessages([]);
        messageIdsRef.clear();
    };

    useEffect(() => {
        const deviceId = `device-${userId}-${uuidv4()}`
        const socket = initializeSocket(userId, deviceId)

        socket.on("connect", () => {
            console.log("✅ Socket connected:", deviceId)
            setConnected(true)
        })

        socket.on("disconnect", () => {
            console.log("❌ Socket disconnected")
            setConnected(false)
        })

        socket.on("new-message", (message: Message) => {
            console.log("📨 New message received:", message.id)

            // ✅ Dublikatni tekshirish
            if (messageIdsRef.has(message.id)) {
                console.log("⚠️ Duplicate ignored:", message.id)
                return
            }
            messageIdsRef.add(message.id)

            setMessages((prev) => [...prev, message])
        })

        socket.on("online-users", (users: string[]) => {
            console.log("👥 Online users:", users.length)
            setOnlineUsers(new Set(users))
        })

        socket.on("online-status", (data: { userId: string; isOnline: boolean }) => {
            console.log("🔵 Status change:", data)
            setOnlineUsers(prev => {
                const newSet = new Set(prev)
                if (data.isOnline) newSet.add(data.userId)
                else newSet.delete(data.userId)
                return newSet
            })
        })

        socket.on("user-typing", (data: { chatId: string; userId: string; isTyping: boolean }) => {
            console.log("⌨️ Typing event:", data)

            if (data.chatId === chatId && data.userId !== userId) {
                setIsTyping(data.isTyping)

                if (data.isTyping) {
                    setTimeout(() => setIsTyping(false), 3000)
                }
            }
        })

        return () => {
            socket.off("connect")
            socket.off("disconnect")
            socket.off("new-message")
            socket.off("online-users")
            socket.off("online-status")
            socket.off("user-typing")
        }
    }, [userId, chatId])

    // ✅ TO'G'IRLANGAN: To'g'ri endpoint ishlatish
    const fetchMessages = useCallback(async () => {
        try {
            setLoading(true)

            // ✅ TO'G'RI - faqat shu chatning xabarlari
            const response = await api.get<Message[]>(`/messages/chat/${chatId}`)

            // ✅ Barcha message ID larini saqlash
            response.data.forEach(msg => messageIdsRef.add(msg.id))

            setMessages(response.data)
        } catch (error) {
            console.error("❌ Fetch messages error:", error)
        } finally {
            setLoading(false)
        }
    }, [chatId])

    useEffect(() => {
        fetchMessages()
    }, [fetchMessages])

    // ✅ TO'G'IRLANGAN: Socket emit olib tashlandi
    const sendMessage = useCallback(
        async (payload: SendMessagePayload) => {
            try {
                // ✅ receiverId ni tekshirish
                if (!payload.receiverId) {
                    throw new Error("receiverId is required for private chat");
                }

                const formData = new FormData();
                formData.append("chatId", payload.chatId);

                if (payload.contentText) {
                    formData.append("contentText", payload.contentText);
                }

                if (payload.replyToMessageId) {
                    formData.append("replyToMessageId", payload.replyToMessageId);
                }

                if (payload.files && payload.files.length > 0) {
                    payload.files.forEach((file) => {
                        formData.append("files", file);
                    });
                }

                // ✅ receiverId ni query parameter sifatida qo'shish
                const url = `/messages/send?receiverId=${payload.receiverId}`;

                console.log("📤 Sending message:", {
                    url,
                    receiverId: payload.receiverId,
                    chatId: payload.chatId,
                    hasText: !!payload.contentText,
                    filesCount: payload.files?.length || 0
                });

                const token = localStorage.getItem("accessToken");
                if (!token) {
                    throw new Error("Access token topilmadi. Iltimos qayta login qiling.");
                }

                const response = await api.post<Message>(url, formData, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        "Authorization": `Bearer ${token}`
                    },
                });

                console.log("✅ Message sent successfully:", response.data.id);
                return response.data;
            } catch (error: any) {
                console.error("❌ Send message error:", {
                    message: error.message,
                    response: error.response?.data,
                    status: error.response?.status
                });
                throw error;
            }
        },
        []
    );

    const sendTypingStatus = useCallback((typing: boolean) => {
        if (!receiverId) return

        const socket = getSocket()
        if (socket) {
            socket.emit("typing", {
                chatId,
                userId,
                receiverId,
                isTyping: typing
            })
        }
    }, [chatId, userId, receiverId])

    return {
        messages,
        loading,
        connected,
        isTyping,
        onlineUsers,
        sendMessage,
        sendTypingStatus,
        refreshMessages: fetchMessages,
        clearMessages
    }
}