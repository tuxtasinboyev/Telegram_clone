"use client"

import type React from "react"

import {
    ArrowLeftIcon,
    CheckIcon,
    Cog6ToothIcon,
    DocumentIcon,
    FaceSmileIcon,
    PaperAirplaneIcon,
    PaperClipIcon,
    UserGroupIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline"
import axios from "axios"
import { useEffect, useRef, useState } from "react"
import { io, type Socket } from "socket.io-client"

interface GroupChatBoxProps {
    currentUser: any
    group: any
    chatId: string
}

interface Message {
    id: string
    contentText?: string
    files?: string[]
    sender: {
        id: string
        displayName: string
        avatarUrl?: string
    }
    createdAt: string
    type: "TEXT" | "IMAGE" | "VIDEO" | "AUDIO" | "FILE"
}

interface Member {
    id: string
    displayName: string
    avatarUrl?: string
    role?: string
}

export default function GroupChatBox({ currentUser, group, chatId }: GroupChatBoxProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [newMessage, setNewMessage] = useState("")
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [mediaPreview, setMediaPreview] = useState<string | null>(null)
    const [fileType, setFileType] = useState<"IMAGE" | "VIDEO" | "FILE" | null>(null)
    const [isConnected, setIsConnected] = useState(false)
    const [showMembersModal, setShowMembersModal] = useState(false)
    const [members, setMembers] = useState<Member[]>([])
    const [showAddMemberModal, setShowAddMemberModal] = useState(false)
    const [phoneNumber, setPhoneNumber] = useState("")
    const [isAddingMember, setIsAddingMember] = useState(false)
    const [currentUserRole, setCurrentUserRole] = useState<string>("")
    const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
    const [newRole, setNewRole] = useState<string>("")
    const [onlineUsers, setOnlineUsers] = useState<string[]>([])
    const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set())
    const [isSending, setIsSending] = useState(false)

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const socketRef = useRef<Socket | null>(null)
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const messageIdsRef = useRef<Set<string>>(new Set())

    useEffect(() => {
        const token = localStorage.getItem("accessToken")
        if (!token || !chatId || !currentUser?.id) return

        socketRef.current = io("http://localhost:3000", {
            auth: { token },
            query: {
                userId: currentUser.id,
                deviceId: `web-${Date.now()}`,
            },
        })

        socketRef.current.on("connect", () => {
            console.log("[v0] Socket connected")
            setIsConnected(true)
            socketRef.current?.emit("join_channel", {
                chatId,
                userId: currentUser.id,
            })
        })

        socketRef.current.on("disconnect", () => {
            console.log("[v0] Socket disconnected")
            setIsConnected(false)
        })

        socketRef.current.on("online-users", (users: string[]) => {
            setOnlineUsers(users)
        })

        socketRef.current.on("online-status", ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
            setOnlineUsers((prev) => (isOnline ? [...new Set([...prev, userId])] : prev.filter((id) => id !== userId)))
        })

        socketRef.current.on("user-typing", ({ userId, isTyping }: { userId: string; isTyping: boolean }) => {
            setTypingUsers((prev) => {
                const newSet = new Set(prev)
                if (isTyping) {
                    newSet.add(userId)
                } else {
                    newSet.delete(userId)
                }
                return newSet
            })
        })

        socketRef.current.on("new-message", (message: any) => {
            console.log("[v0] New message received:", message.id)

            if (messageIdsRef.current.has(message.id)) {
                console.log("[v0] Duplicate ignored:", message.id)
                return
            }
            messageIdsRef.current.add(message.id)

            const formattedMessage: Message = {
                id: message.id,
                contentText: message.contentText,
                files: message.attachments?.map((att: any) => att.fileUrl) || [],
                sender: {
                    id: message.sender.id,
                    displayName: message.sender.displayName || message.sender.username || "User",
                    avatarUrl: message.sender.avatarUrl,
                },
                createdAt: message.createdAt,
                type: message.attachments?.[0]?.fileType?.toUpperCase() || "TEXT",
            }

            setMessages((prev) => [...prev, formattedMessage])
        })

        socketRef.current.on("message_deleted", ({ messageId }: { messageId: string }) => {
            setMessages((prev) => prev.filter((msg) => msg.id !== messageId))
            messageIdsRef.current.delete(messageId)
        })

        socketRef.current.on("member_added", (data: any) => {
            if (data.chatId === chatId) {
                loadMembers()
            }
        })

        socketRef.current.on("member_role_updated", (data: any) => {
            if (data.chatId === chatId) {
                loadMembers()
            }
        })

        return () => {
            if (socketRef.current) {
                socketRef.current.emit("leave_channel", {
                    chatId,
                    userId: currentUser.id,
                })
                socketRef.current.disconnect()
            }
        }
    }, [chatId, currentUser?.id])

    useEffect(() => {
        if (!chatId) return
        loadMessages()
        loadMembers()
    }, [chatId])

    const loadMessages = async () => {
        try {
            const token = localStorage.getItem("accessToken")
            const response = await axios.get(`http://localhost:3000/messages/chat/${chatId}`, {
                headers: { Authorization: `Bearer ${token}` },
            })

            const formattedMessages = response.data.map((msg: any) => {
                messageIdsRef.current.add(msg.id)
                return {
                    id: msg.id,
                    contentText: msg.contentText,
                    files: msg.attachments?.map((att: any) => att.fileUrl) || [],
                    sender: {
                        id: msg.sender.id,
                        displayName: msg.sender.displayName || msg.sender.username || "User",
                        avatarUrl: msg.sender.avatarUrl,
                    },
                    createdAt: msg.createdAt,
                    type: msg.attachments?.[0]?.fileType?.toUpperCase() || "TEXT",
                }
            })

            setMessages(formattedMessages)
        } catch (err) {
            console.error("[v0] Load messages error:", err)
        }
    }

    const loadMembers = async () => {
        try {
            const token = localStorage.getItem("accessToken")
            const response = await axios.get(`http://localhost:3000/chat-members/${chatId}`, {
                headers: { Authorization: `Bearer ${token}` },
            })

            const formattedMembers = response.data.map((member: any) => ({
                id: member.userId,
                displayName: member.user.displayName,
                avatarUrl: member.user.avatarUrl || null,
                role: member.role,
            }))

            setMembers(formattedMembers)

            const currentMember = response.data.find((m: any) => m.userId === currentUser.id)
            if (currentMember) {
                setCurrentUserRole(currentMember.role)
            }
        } catch (err) {
            console.error("[v0] Load members error:", err)
        }
    }

    const handleUpdateMemberRole = async (memberId: string, role: string) => {
        try {
            const token = localStorage.getItem("accessToken")
            await axios.patch(
                `http://localhost:3000/chat-members/${chatId}/${memberId}`,
                { role },
                { headers: { Authorization: `Bearer ${token}` } },
            )

            if (socketRef.current?.connected) {
                socketRef.current.emit("member_role_updated", { chatId, memberId, role })
            }

            setEditingMemberId(null)
            setNewRole("")
            loadMembers()
            alert("Role o'zgartirildi!")
        } catch (err: any) {
            console.error("[v0] Update role error:", err)
            alert(err.response?.data?.message || "Xatolik!")
        }
    }

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages])

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setSelectedFile(file)

        if (file.type.startsWith("image/")) {
            setFileType("IMAGE")
            const reader = new FileReader()
            reader.onload = (e) => setMediaPreview(e.target?.result as string)
            reader.readAsDataURL(file)
        } else if (file.type.startsWith("video/")) {
            setFileType("VIDEO")
            const reader = new FileReader()
            reader.onload = (e) => setMediaPreview(e.target?.result as string)
            reader.readAsDataURL(file)
        } else {
            setFileType("FILE")
            setMediaPreview(null)
        }
    }

    const handleTyping = () => {
        if (socketRef.current?.connected) {
            socketRef.current.emit("typing", {
                chatId,
                userId: currentUser.id,
                isTyping: true,
            })

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current)
            }

            typingTimeoutRef.current = setTimeout(() => {
                socketRef.current?.emit("typing", {
                    chatId,
                    userId: currentUser.id,
                    isTyping: false,
                })
            }, 2000)
        }
    }

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault()

        if (isSending || (!newMessage.trim() && !selectedFile)) return

        setIsSending(true)

        try {
            const token = localStorage.getItem("accessToken")
            const formData = new FormData()

            formData.append("chatId", chatId)
            if (newMessage.trim()) formData.append("contentText", newMessage)
            if (selectedFile) formData.append("files", selectedFile)

            await axios.post("http://localhost:3000/messages/send", formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data",
                },
            })

            setNewMessage("")
            setSelectedFile(null)
            setMediaPreview(null)
            setFileType(null)
        } catch (err: any) {
            console.error("[v0] Send error:", err)
            alert(err.response?.data?.message || "Xatolik!")
        } finally {
            setIsSending(false)
        }
    }

    const handleAddMember = async () => {
        if (!phoneNumber.trim()) {
            alert("Telefon raqam kiriting!")
            return
        }

        setIsAddingMember(true)
        try {
            const token = localStorage.getItem("accessToken")
            const response = await axios.post(
                `http://localhost:3000/chat-members?phone=${encodeURIComponent(phoneNumber)}`,
                { chatId },
                { headers: { Authorization: `Bearer ${token}` } },
            )

            if (socketRef.current?.connected) {
                socketRef.current.emit("member_added", { chatId, member: response.data })
            }

            alert("A'zo qo'shildi!")
            setPhoneNumber("")
            setShowAddMemberModal(false)
            loadMembers()
        } catch (err: any) {
            console.error("[v0] Add member error:", err)
            alert(err.response?.data?.message || "Xatolik!")
        } finally {
            setIsAddingMember(false)
        }
    }

    const removeMediaPreview = () => {
        setSelectedFile(null)
        setMediaPreview(null)
        setFileType(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
    }

    const formatTime = (dateString: string) => {
        try {
            const date = new Date(dateString)
            return date.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            })
        } catch {
            return "00:00"
        }
    }

    const getMessageType = (message: Message): string => {
        if (message.files && message.files.length > 0) {
            const fileUrl = message.files[0].toLowerCase()
            if (fileUrl.match(/\.(jpg|jpeg|png|gif|webp)$/)) return "IMAGE"
            if (fileUrl.match(/\.(mp4|webm|mov)$/)) return "VIDEO"
            if (fileUrl.match(/\.(mp3|wav|ogg)$/)) return "AUDIO"
            return "FILE"
        }
        return "TEXT"
    }

    const canManageMembers = currentUserRole === "OWNER" || currentUserRole === "ADMIN"
    const onlineMembersCount = members.filter((m) => onlineUsers.includes(m.id)).length

    const typingUserNames = Array.from(typingUsers)
        .filter((userId) => userId !== currentUser.id)
        .map((userId) => members.find((m) => m.id === userId)?.displayName)
        .filter(Boolean)

    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case "OWNER":
                return "bg-purple-500/20 text-purple-300 border-purple-500/30"
            case "ADMIN":
                return "bg-amber-500/20 text-amber-300 border-amber-500/30"
            default:
                return "bg-teal-500/20 text-teal-300 border-teal-500/30"
        }
    }

    const getRoleLabel = (role: string) => {
        switch (role) {
            case "OWNER":
                return "Egasi"
            case "ADMIN":
                return "Admin"
            default:
                return "A'zo"
        }
    }

    return (
        <div className="flex flex-col h-screen bg-telegram-bg text-white">
            {/* Header */}
            <div className="flex items-center px-4 py-3 border-b border-telegram-border bg-telegram-header shadow-lg">
                <button aria-label="Back" className="mr-3 p-2 hover:bg-white/10 rounded-full transition-colors lg:hidden">
                    <ArrowLeftIcon className="w-5 h-5" />
                </button>

                <div
                    className="flex items-center space-x-3 flex-1 cursor-pointer hover:bg-white/5 rounded-lg p-2 -ml-2 transition-colors"
                    onClick={() => setShowMembersModal(true)}
                >
                    <div className="relative">
                        <img
                            src={group.avatar || "/placeholder.svg"}
                            alt={group.name}
                            className="w-11 h-11 rounded-full object-cover border-2 border-telegram-accent shadow-md"
                        />
                        {isConnected && (
                            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-telegram-header" />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h2 className="font-semibold text-base truncate">{group.name}</h2>
                        <p className="text-xs text-telegram-muted">
                            {onlineMembersCount > 0
                                ? `${onlineMembersCount} online, ${members.length} a'zo`
                                : `${members.length} a'zo`}
                        </p>
                    </div>
                </div>

                <div className="flex items-center space-x-2">
                    {canManageMembers && (
                        <button
                            aria-label="Add member"
                            onClick={() => setShowAddMemberModal(true)}
                            className="text-telegram-accent hover:bg-telegram-accent/10 p-2 rounded-full transition-colors"
                        >
                            <UserGroupIcon className="w-6 h-6" />
                        </button>
                    )}
                    <button
                        aria-label="Settings"
                        className="text-telegram-muted hover:bg-white/5 p-2 rounded-full transition-colors"
                    >
                        <Cog6ToothIcon className="w-6 h-6" />
                    </button>
                </div>
            </div>

            {/* Typing Indicator */}
            {typingUserNames.length > 0 && (
                <div className="px-4 py-2 bg-telegram-header border-b border-telegram-border">
                    <p className="text-sm text-telegram-accent italic animate-pulse">{typingUserNames.join(", ")} yozmoqda...</p>
                </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto bg-telegram-bg p-4 space-y-2">
                <div className="max-w-4xl mx-auto">
                    {messages.length === 0 ? (
                        <div className="text-center text-telegram-muted py-12">
                            <UserGroupIcon className="w-16 h-16 mx-auto mb-4 opacity-30" />
                            <p className="text-lg font-medium">Xabarlar yo'q</p>
                            <p className="text-sm mt-2">Birinchi bo'lib xabar yuboring!</p>
                        </div>
                    ) : (
                        messages.map((message) => {
                            const messageType = getMessageType(message)
                            const isOwn = message.sender.id === currentUser.id
                            const senderMember = members.find((m) => m.id === message.sender.id)

                            return (
                                <div key={message.id} className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-2`}>
                                    <div className={`max-w-[70%] lg:max-w-[60%] ${isOwn ? "ml-auto" : ""}`}>
                                        {!isOwn && (
                                            <div className="flex items-center space-x-2 mb-1 px-1">
                                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-telegram-accent to-blue-500 flex items-center justify-center text-xs font-bold shadow-md">
                                                    {message.sender.displayName
                                                        .split(" ")
                                                        .map((n) => n[0])
                                                        .join("")
                                                        .toUpperCase()
                                                        .slice(0, 2)}
                                                </div>
                                                <span className="text-xs font-medium text-telegram-accent">{message.sender.displayName}</span>
                                                {senderMember?.role && senderMember.role !== "MEMBER" && (
                                                    <span
                                                        className={`text-xs px-2 py-0.5 rounded-full border ${getRoleBadgeColor(senderMember.role)}`}
                                                    >
                                                        {getRoleLabel(senderMember.role)}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        <div
                                            className={`rounded-2xl px-4 py-2 shadow-lg backdrop-blur-sm ${isOwn ? "bg-telegram-message-out rounded-tr-sm" : "bg-telegram-message-in rounded-tl-sm"
                                                }`}
                                        >
                                            {message.files && message.files.length > 0 && (
                                                <div className="mb-2">
                                                    {messageType === "IMAGE" && (
                                                        <img
                                                            src={message.files[0] || "/placeholder.svg"}
                                                            alt="Shared"
                                                            className="rounded-xl max-w-full h-auto max-h-96 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                                            onClick={() => window.open(message.files![0], "_blank")}
                                                        />
                                                    )}
                                                    {messageType === "VIDEO" && (
                                                        <video src={message.files[0]} controls className="rounded-xl max-w-full" />
                                                    )}
                                                    {messageType === "AUDIO" && <audio src={message.files[0]} controls className="w-full" />}
                                                    {messageType === "FILE" && (
                                                        <div className="flex items-center space-x-3 bg-black/20 rounded-xl p-3 hover:bg-black/30 transition-colors">
                                                            <DocumentIcon className="w-10 h-10 text-telegram-accent" />
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-medium truncate">Fayl</p>
                                                                <p className="text-xs text-telegram-muted truncate">
                                                                    {message.files[0].split("/").pop()}
                                                                </p>
                                                            </div>
                                                            <a
                                                                href={message.files[0]}
                                                                download
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-telegram-accent text-xs px-3 py-1.5 bg-telegram-accent/20 rounded-lg hover:bg-telegram-accent/30 transition-colors whitespace-nowrap"
                                                            >
                                                                Yuklab olish
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {message.contentText && (
                                                <p className="whitespace-pre-wrap break-words leading-relaxed">{message.contentText}</p>
                                            )}

                                            <div
                                                className={`flex items-center justify-end space-x-1 text-xs mt-1 ${isOwn ? "text-telegram-time-out" : "text-telegram-time-in"
                                                    }`}
                                            >
                                                <span>{formatTime(message.createdAt)}</span>
                                                {isOwn && <CheckIcon className="w-4 h-4" />}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Media Preview */}
            {mediaPreview && (
                <div className="px-4 py-3 bg-telegram-header border-t border-telegram-border">
                    <div className="max-w-4xl mx-auto flex items-center justify-between bg-telegram-bg/50 rounded-xl p-3">
                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                            {fileType === "IMAGE" && (
                                <>
                                    <img
                                        src={mediaPreview || "/placeholder.svg"}
                                        alt="Preview"
                                        className="w-16 h-16 rounded-lg object-cover shadow-md"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">Rasm</p>
                                        <p className="text-xs text-telegram-muted truncate">{selectedFile?.name}</p>
                                    </div>
                                </>
                            )}
                            {fileType === "VIDEO" && (
                                <>
                                    <video src={mediaPreview} className="w-16 h-16 rounded-lg object-cover shadow-md" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">Video</p>
                                        <p className="text-xs text-telegram-muted truncate">{selectedFile?.name}</p>
                                    </div>
                                </>
                            )}
                            {fileType === "FILE" && (
                                <div className="flex items-center space-x-3">
                                    <DocumentIcon className="w-10 h-10 text-telegram-accent" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium truncate">{selectedFile?.name}</p>
                                        <p className="text-xs text-telegram-muted">{((selectedFile?.size || 0) / 1024).toFixed(1)} KB</p>
                                    </div>
                                </div>
                            )}
                        </div>
                        <button
                            aria-label="Remove preview"
                            onClick={removeMediaPreview}
                            className="text-telegram-muted hover:text-white hover:bg-white/10 p-2 rounded-full transition-colors ml-2"
                        >
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            {/* Message Input */}
            <form onSubmit={sendMessage} className="p-3 bg-telegram-header border-t border-telegram-border">
                <div className="max-w-4xl mx-auto flex items-end space-x-2">
                    <button
                        aria-label="Attach file"
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-telegram-muted hover:text-telegram-accent hover:bg-telegram-accent/10 p-2.5 rounded-full transition-colors"
                        disabled={isSending}
                    >
                        <PaperClipIcon className="w-6 h-6" />
                    </button>
                    <input
                        aria-label="File input"
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                        onChange={handleFileSelect}
                    />

                    <div className="flex-1 bg-telegram-input rounded-xl border border-telegram-border focus-within:border-telegram-accent transition-colors">
                        <textarea
                            value={newMessage}
                            onChange={(e) => {
                                setNewMessage(e.target.value)
                                handleTyping()
                            }}
                            placeholder="Xabar yozing..."
                            rows={1}
                            disabled={isSending}
                            className="w-full bg-transparent border-0 resize-none py-3 px-4 text-white placeholder-telegram-muted focus:outline-none max-h-32"
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey && !isSending) {
                                    e.preventDefault()
                                    sendMessage(e)
                                }
                            }}
                        />
                    </div>

                    <button
                        aria-label="Emoji"
                        type="button"
                        className="text-telegram-muted hover:text-telegram-accent hover:bg-telegram-accent/10 p-2.5 rounded-full transition-colors"
                        disabled={isSending}
                    >
                        <FaceSmileIcon className="w-6 h-6" />
                    </button>

                    {(newMessage.trim() || selectedFile) && (
                        <button
                            type="submit"
                            disabled={isSending}
                            className="bg-telegram-accent text-white p-3 rounded-full hover:bg-telegram-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
                        >
                            {isSending ? (
                                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <PaperAirplaneIcon className="w-6 h-6" />
                            )}
                        </button>
                    )}
                </div>
            </form>

            {/* Members Modal */}
            {showMembersModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
                    <div className="bg-telegram-header rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
                        {/* Modal Header */}
                        <div className="bg-telegram-header p-5 border-b border-telegram-border flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <div className="relative">
                                    <img
                                        src={group.avatar || "/placeholder.svg"}
                                        alt={group.name}
                                        className="w-14 h-14 rounded-full object-cover border-2 border-telegram-accent shadow-lg"
                                    />
                                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-telegram-header flex items-center justify-center shadow-md">
                                        <span className="text-xs font-bold">{members.length}</span>
                                    </div>
                                </div>
                                <div>
                                    <h2 className="text-xl font-semibold text-white">{group.name}</h2>
                                    <p className="text-sm text-telegram-muted">{onlineMembersCount} online</p>
                                </div>
                            </div>
                            {canManageMembers && (
                                <button
                                    aria-label="Add member"
                                    onClick={() => {
                                        setShowMembersModal(false)
                                        setShowAddMemberModal(true)
                                    }}
                                    className="bg-telegram-accent hover:bg-telegram-accent-hover text-white p-2.5 rounded-full transition-colors shadow-md"
                                >
                                    <UserGroupIcon className="w-5 h-5" />
                                </button>
                            )}
                        </div>

                        {/* Members List */}
                        <div className="max-h-96 overflow-y-auto">
                            <ul className="divide-y divide-telegram-border">
                                {members.map((m) => (
                                    <li key={m.id} className="p-4 hover:bg-telegram-bg/50 transition-colors group">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                                                <div className="relative flex-shrink-0">
                                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-telegram-accent to-blue-500 flex items-center justify-center text-white font-semibold text-base shadow-md">
                                                        {m.avatarUrl ? (
                                                            <img
                                                                src={m.avatarUrl || "/placeholder.svg"}
                                                                alt={m.displayName}
                                                                className="w-12 h-12 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            m.displayName
                                                                .split(" ")
                                                                .map((n) => n[0])
                                                                .join("")
                                                                .toUpperCase()
                                                                .slice(0, 2)
                                                        )}
                                                    </div>
                                                    {onlineUsers.includes(m.id) && (
                                                        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-telegram-header shadow-sm" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-white font-medium truncate">{m.displayName}</span>
                                                        {m.id === currentUser.id && <span className="text-xs text-telegram-muted">(Siz)</span>}
                                                    </div>
                                                    <div className="flex items-center space-x-2 mt-1">
                                                        <span
                                                            className={`text-xs px-2 py-1 rounded-full border ${getRoleBadgeColor(m.role || "MEMBER")}`}
                                                        >
                                                            {getRoleLabel(m.role || "MEMBER")}
                                                        </span>
                                                        {onlineUsers.includes(m.id) && (
                                                            <span className="text-xs text-green-400 font-medium">• Online</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Role Management - Only for Owner */}
                                            {canManageMembers && m.id !== currentUser.id && currentUserRole === "OWNER" && (
                                                <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                                                    {editingMemberId === m.id ? (
                                                        <div className="flex items-center space-x-2">
                                                            <select
                                                                aria-label="Select role"
                                                                value={newRole}
                                                                onChange={(e) => setNewRole(e.target.value)}
                                                                className="bg-telegram-input border border-telegram-border rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-telegram-accent"
                                                            >
                                                                <option value="MEMBER">A'zo</option>
                                                                <option value="ADMIN">Admin</option>
                                                            </select>
                                                            <button
                                                                aria-label="Confirm"
                                                                onClick={() => handleUpdateMemberRole(m.id, newRole)}
                                                                className="bg-green-500 hover:bg-green-600 text-white p-1.5 rounded-lg transition-colors"
                                                            >
                                                                <CheckIcon className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                aria-label="Cancel"
                                                                onClick={() => setEditingMemberId(null)}
                                                                className="bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-lg transition-colors"
                                                            >
                                                                <XMarkIcon className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => {
                                                                setEditingMemberId(m.id)
                                                                setNewRole(m.role || "MEMBER")
                                                            }}
                                                            className="text-telegram-muted hover:text-white p-2 rounded-lg bg-telegram-input hover:bg-telegram-bg transition-colors"
                                                            title="Rolni o'zgartirish"
                                                        >
                                                            <Cog6ToothIcon className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-telegram-border">
                            <button
                                onClick={() => setShowMembersModal(false)}
                                className="w-full bg-telegram-accent hover:bg-telegram-accent-hover text-white py-3 rounded-xl font-medium transition-colors flex items-center justify-center space-x-2 shadow-md"
                            >
                                <XMarkIcon className="w-5 h-5" />
                                <span>Yopish</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Member Modal */}
            {showAddMemberModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
                    <div className="bg-telegram-header rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
                        <div className="bg-telegram-header p-5 border-b border-telegram-border">
                            <h2 className="text-xl font-semibold text-white flex items-center space-x-2">
                                <UserGroupIcon className="w-6 h-6 text-telegram-accent" />
                                <span>Yangi a'zo qo'shish</span>
                            </h2>
                        </div>
                        <div className="p-5">
                            <div className="mb-6">
                                <label className="block text-telegram-muted text-sm mb-3 font-medium">Telefon raqam</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <span className="text-telegram-muted font-medium">+998</span>
                                    </div>
                                    <input
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        placeholder="90 123 45 67"
                                        className="w-full p-3 pl-20 rounded-xl bg-telegram-input border border-telegram-border text-white placeholder-telegram-muted focus:outline-none focus:ring-2 focus:ring-telegram-accent focus:border-transparent transition-all"
                                    />
                                </div>
                                <p className="text-xs text-telegram-muted mt-2">
                                    Telegram hisobiga bog'langan telefon raqamini kiriting
                                </p>
                            </div>

                            <div className="flex justify-end space-x-3">
                                <button
                                    onClick={() => setShowAddMemberModal(false)}
                                    className="px-5 py-2.5 bg-telegram-bg hover:bg-telegram-input text-white rounded-xl transition-colors flex items-center space-x-2"
                                >
                                    <XMarkIcon className="w-4 h-4" />
                                    <span>Bekor qilish</span>
                                </button>
                                <button
                                    onClick={handleAddMember}
                                    disabled={isAddingMember || !phoneNumber.trim()}
                                    className={`px-5 py-2.5 rounded-xl font-medium transition-all flex items-center space-x-2 shadow-md ${isAddingMember || !phoneNumber.trim()
                                        ? "bg-telegram-accent/50 cursor-not-allowed opacity-50"
                                        : "bg-telegram-accent hover:bg-telegram-accent-hover"
                                        } text-white`}
                                >
                                    {isAddingMember ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Qo'shilmoqda...</span>
                                        </>
                                    ) : (
                                        <>
                                            <CheckIcon className="w-4 h-4" />
                                            <span>Qo'shish</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
