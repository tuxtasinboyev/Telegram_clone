"use client";

import {
    CheckIcon,
    DocumentIcon,
    FaceSmileIcon,
    PaperAirplaneIcon,
    PaperClipIcon,
    UserGroupIcon,
    XMarkIcon
} from "@heroicons/react/24/outline";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

interface ChannelChatBoxProps {
    currentUser: any;
    channel: any;
    chatId: string;
}

interface Message {
    id: string;
    contentText?: string;
    files?: string[];
    sender: {
        id: string;
        displayName: string;
        avatarUrl?: string;
    };
    createdAt: string;
    type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE';
}

interface Member {
    id: string;
    displayName: string;
    avatarUrl?: string;
    role?: string;
}

export default function ChannelChatBox({ currentUser, channel, chatId }: ChannelChatBoxProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [fileType, setFileType] = useState<'IMAGE' | 'VIDEO' | 'FILE' | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [showMembersModal, setShowMembersModal] = useState(false);
    const [members, setMembers] = useState<Member[]>([]);
    const [showAddMemberModal, setShowAddMemberModal] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState("");
    const [isAddingMember, setIsAddingMember] = useState(false);
    const [currentUserRole, setCurrentUserRole] = useState<string>("");
    const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
    const [newRole, setNewRole] = useState<string>("");
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
    const [isSending, setIsSending] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const socketRef = useRef<Socket | null>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const messageIdsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        const token = localStorage.getItem("accessToken");
        if (!token || !chatId || !currentUser?.id) return;

        socketRef.current = io("http://localhost:3000", {
            auth: { token },
            query: {
                userId: currentUser.id,
                deviceId: `web-${Date.now()}`
            }
        });

        socketRef.current.on("connect", () => {
            console.log("✅ Socket connected");
            setIsConnected(true);
            socketRef.current?.emit("join_channel", {
                chatId,
                userId: currentUser.id
            });
        });

        socketRef.current.on("disconnect", () => {
            console.log("❌ Socket disconnected");
            setIsConnected(false);
        });

        socketRef.current.on("online-users", (users: string[]) => {
            setOnlineUsers(users);
        });

        socketRef.current.on("online-status", ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
            setOnlineUsers(prev =>
                isOnline ? [...new Set([...prev, userId])] : prev.filter(id => id !== userId)
            );
        });

        socketRef.current.on("user-typing", ({ userId, isTyping }: { userId: string; isTyping: boolean }) => {
            setTypingUsers(prev => {
                const newSet = new Set(prev);
                if (isTyping) {
                    newSet.add(userId);
                } else {
                    newSet.delete(userId);
                }
                return newSet;
            });
        });

        socketRef.current.on("new-message", (message: any) => {
            console.log("📨 New message received:", message.id);

            if (messageIdsRef.current.has(message.id)) {
                console.log("⚠️ Duplicate ignored:", message.id);
                return;
            }
            messageIdsRef.current.add(message.id);

            const formattedMessage: Message = {
                id: message.id,
                contentText: message.contentText,
                files: message.attachments?.map((att: any) => att.fileUrl) || [],
                sender: {
                    id: message.sender.id,
                    displayName: message.sender.displayName || message.sender.username || 'User',
                    avatarUrl: message.sender.avatarUrl
                },
                createdAt: message.createdAt,
                type: message.attachments?.[0]?.fileType?.toUpperCase() || 'TEXT'
            };

            setMessages(prev => [...prev, formattedMessage]);
        });

        socketRef.current.on("message_deleted", ({ messageId }: { messageId: string }) => {
            setMessages(prev => prev.filter(msg => msg.id !== messageId));
            messageIdsRef.current.delete(messageId);
        });

        socketRef.current.on("member_added", (data: any) => {
            if (data.chatId === chatId) {
                loadMembers();
            }
        });

        socketRef.current.on("member_role_updated", (data: any) => {
            if (data.chatId === chatId) {
                loadMembers();
            }
        });

        return () => {
            if (socketRef.current) {
                socketRef.current.emit("leave_channel", {
                    chatId,
                    userId: currentUser.id
                });
                socketRef.current.disconnect();
            }
        };
    }, [chatId, currentUser?.id]);

    useEffect(() => {
        if (!chatId) return;
        loadMessages();
        loadMembers();
    }, [chatId]);

    const loadMessages = async () => {
        try {
            const token = localStorage.getItem("accessToken");
            const response = await axios.get(
                `http://localhost:3000/messages/chat/${chatId}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const formattedMessages = response.data.map((msg: any) => {
                messageIdsRef.current.add(msg.id);
                return {
                    id: msg.id,
                    contentText: msg.contentText,
                    files: msg.attachments?.map((att: any) => att.fileUrl) || [],
                    sender: {
                        id: msg.sender.id,
                        displayName: msg.sender.displayName || msg.sender.username || 'User',
                        avatarUrl: msg.sender.avatarUrl
                    },
                    createdAt: msg.createdAt,
                    type: msg.attachments?.[0]?.fileType?.toUpperCase() || 'TEXT'
                };
            });

            setMessages(formattedMessages);
        } catch (err) {
            console.error("❌ Load messages error:", err);
        }
    };

    const loadMembers = async () => {
        try {
            const token = localStorage.getItem("accessToken");
            const response = await axios.get(
                `http://localhost:3000/chat-members/${chatId}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const formattedMembers = response.data.map((member: any) => ({
                id: member.userId,
                displayName: member.user.displayName,
                avatarUrl: member.user.avatarUrl || null,
                role: member.role
            }));

            setMembers(formattedMembers);

            const currentMember = response.data.find((m: any) => m.userId === currentUser.id);
            if (currentMember) {
                setCurrentUserRole(currentMember.role);
            }
        } catch (err) {
            console.error("❌ Load members error:", err);
        }
    };

    const handleUpdateMemberRole = async (memberId: string, role: string) => {
        try {
            const token = localStorage.getItem("accessToken");
            await axios.patch(
                `http://localhost:3000/chat-members/${chatId}/${memberId}`,
                { role },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (socketRef.current?.connected) {
                socketRef.current.emit("member_role_updated", { chatId, memberId, role });
            }

            setEditingMemberId(null);
            setNewRole("");
            loadMembers();
            alert("Role o'zgartirildi!");
        } catch (err: any) {
            console.error("❌ Update role error:", err);
            alert(err.response?.data?.message || "Xatolik!");
        }
    };

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setSelectedFile(file);

        if (file.type.startsWith('image/')) {
            setFileType('IMAGE');
            const reader = new FileReader();
            reader.onload = (e) => setMediaPreview(e.target?.result as string);
            reader.readAsDataURL(file);
        } else if (file.type.startsWith('video/')) {
            setFileType('VIDEO');
            const reader = new FileReader();
            reader.onload = (e) => setMediaPreview(e.target?.result as string);
            reader.readAsDataURL(file);
        } else {
            setFileType('FILE');
            setMediaPreview(null);
        }
    };

    const handleTyping = () => {
        if (socketRef.current?.connected) {
            socketRef.current.emit("typing", {
                chatId,
                userId: currentUser.id,
                isTyping: true
            });

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            typingTimeoutRef.current = setTimeout(() => {
                socketRef.current?.emit("typing", {
                    chatId,
                    userId: currentUser.id,
                    isTyping: false
                });
            }, 2000);
        }
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();

        if (isSending || (!newMessage.trim() && !selectedFile)) return;

        setIsSending(true);

        try {
            const token = localStorage.getItem("accessToken");
            const formData = new FormData();

            formData.append("chatId", chatId);
            if (newMessage.trim()) formData.append("contentText", newMessage);
            if (selectedFile) formData.append("files", selectedFile);

            await axios.post("http://localhost:3000/messages/send", formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data",
                },
            });

            setNewMessage("");
            setSelectedFile(null);
            setMediaPreview(null);
            setFileType(null);
        } catch (err: any) {
            console.error("❌ Send error:", err);
            alert(err.response?.data?.message || "Xatolik!");
        } finally {
            setIsSending(false);
        }
    };

    const handleAddMember = async () => {
        if (!phoneNumber.trim()) {
            alert("Telefon raqam kiriting!");
            return;
        }

        setIsAddingMember(true);
        try {
            const token = localStorage.getItem("accessToken");
            const response = await axios.post(
                `http://localhost:3000/chat-members?phone=${encodeURIComponent(phoneNumber)}`,
                { chatId },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (socketRef.current?.connected) {
                socketRef.current.emit("member_added", { chatId, member: response.data });
            }

            alert("A'zo qo'shildi!");
            setPhoneNumber("");
            setShowAddMemberModal(false);
            loadMembers();
        } catch (err: any) {
            console.error("❌ Add member error:", err);
            alert(err.response?.data?.message || "Xatolik!");
        } finally {
            setIsAddingMember(false);
        }
    };

    const removeMediaPreview = () => {
        setSelectedFile(null);
        setMediaPreview(null);
        setFileType(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const formatTime = (dateString: string) => {
        try {
            const date = new Date(dateString);
            return date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
        } catch {
            return '00:00';
        }
    };

    const getMessageType = (message: Message): string => {
        if (message.files && message.files.length > 0) {
            const fileUrl = message.files[0].toLowerCase();
            if (fileUrl.match(/\.(jpg|jpeg|png|gif|webp)$/)) return 'IMAGE';
            if (fileUrl.match(/\.(mp4|webm|mov)$/)) return 'VIDEO';
            if (fileUrl.match(/\.(mp3|wav|ogg)$/)) return 'AUDIO';
            return 'FILE';
        }
        return 'TEXT';
    };

    const canWriteMessages = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';
    const canManageMembers = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';
    const onlineMembersCount = members.filter(m => onlineUsers.includes(m.id)).length;

    const typingUserNames = Array.from(typingUsers)
        .filter(userId => userId !== currentUser.id)
        .map(userId => members.find(m => m.id === userId)?.displayName)
        .filter(Boolean);

    return (
        <div className="flex flex-col h-screen bg-[#0b141a] text-white">
            <div className="flex items-center px-4 py-3 border-b border-gray-700 bg-[#202c33]">
                <div className="flex items-center space-x-4 flex-1 cursor-pointer hover:bg-gray-700/30 rounded-lg p-2 -ml-2" onClick={() => setShowMembersModal(true)}>
                    <div className="relative">
                        <img src={channel.avatar} alt={channel.name} className="w-10 h-10 rounded-full object-cover border-2 border-teal-500" />
                        {isConnected && (<div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#202c33]" />)}
                    </div>
                    <div>
                        <h2 className="font-semibold">{channel.name}</h2>
                        <p className="text-sm text-gray-300">{onlineMembersCount}/{members.length} online</p>
                    </div>
                </div>
                {canManageMembers && (
                    <button aria-label="buton" onClick={() => setShowAddMemberModal(true)} className="text-teal-400 hover:text-teal-300">
                        <UserGroupIcon className="w-6 h-6" />
                    </button>
                )}
            </div>

            {typingUserNames.length > 0 && (
                <div className="px-4 py-2 bg-[#202c33] border-b border-gray-700">
                    <p className="text-sm text-teal-400 italic">{typingUserNames.join(', ')} yozmoqda...</p>
                </div>
            )}

            <div className="flex-1 overflow-y-auto bg-[#0b141a] p-4">
                <div className="max-w-3xl mx-auto space-y-3">
                    {messages.length === 0 ? (
                        <div className="text-center text-gray-500 py-8">
                            <p>Xabarlar yo'q</p>
                        </div>
                    ) : (
                        messages.map((message) => {
                            const messageType = getMessageType(message);
                            const isOwn = message.sender.id === currentUser.id;
                            const senderMember = members.find(m => m.id === message.sender.id);

                            return (
                                <div key={message.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                                    <div className={`max-w-xs lg:max-w-md ${isOwn ? "ml-auto" : ""}`}>
                                        {!isOwn && (
                                            <div className="flex items-center space-x-2 mb-1">
                                                <div className="w-6 h-6 rounded-full bg-teal-500 flex items-center justify-center text-xs font-semibold">
                                                    {message.sender.displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                                </div>
                                                <span className="text-xs text-gray-400">{message.sender.displayName}</span>
                                                {senderMember?.role && senderMember.role !== 'MEMBER' && (
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-400">{senderMember.role}</span>
                                                )}
                                            </div>
                                        )}

                                        <div className={`rounded-2xl px-4 py-2 shadow-lg ${isOwn ? "bg-[#005c4b] rounded-tr-none" : "bg-[#202c33] rounded-tl-none"}`}>
                                            {message.files && message.files.length > 0 && (
                                                <div className="mb-2">
                                                    {messageType === 'IMAGE' && <img src={message.files[0]} alt="Shared" className="rounded-lg max-w-full h-auto max-h-96 object-cover cursor-pointer" onClick={() => window.open(message.files![0], '_blank')} />}
                                                    {messageType === 'VIDEO' && <video src={message.files[0]} controls className="rounded-lg max-w-full" />}
                                                    {messageType === 'AUDIO' && <audio src={message.files[0]} controls className="w-full" />}
                                                    {messageType === 'FILE' && (
                                                        <div className="flex items-center space-x-3 bg-black/30 rounded-lg p-3">
                                                            <DocumentIcon className="w-8 h-8 text-teal-400" />
                                                            <div className="flex-1">
                                                                <p className="text-sm font-medium">Fayl</p>
                                                                <p className="text-xs text-gray-400">{message.files[0].split('/').pop()}</p>
                                                            </div>
                                                            <a href={message.files[0]} download target="_blank" rel="noopener noreferrer" className="text-teal-400 text-sm px-3 py-1 bg-teal-400/20 rounded-lg">Yuklab olish</a>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {message.contentText && <p className="whitespace-pre-wrap break-words">{message.contentText}</p>}

                                            <div className={`flex items-center justify-end space-x-1 text-xs mt-1 ${isOwn ? 'text-[#8db3ab]' : 'text-gray-500'}`}>
                                                <span>{formatTime(message.createdAt)}</span>
                                                {isOwn && <CheckIcon className="w-4 h-4" />}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {mediaPreview && canWriteMessages && (
                <div className="px-4 py-2 bg-[#202c33] border-t border-gray-700">
                    <div className="max-w-3xl mx-auto flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            {fileType === 'IMAGE' && <><img src={mediaPreview} alt="Preview" className="w-16 h-16 rounded-lg object-cover" /><div><p className="text-sm font-medium">Rasm</p><p className="text-xs text-gray-400">{selectedFile?.name}</p></div></>}
                            {fileType === 'VIDEO' && <><video src={mediaPreview} className="w-16 h-16 rounded-lg object-cover" /><div><p className="text-sm font-medium">Video</p><p className="text-xs text-gray-400">{selectedFile?.name}</p></div></>}
                            {fileType === 'FILE' && (<div className="flex items-center space-x-3"><DocumentIcon className="w-8 h-8 text-teal-400" /><div><p className="text-sm font-medium">{selectedFile?.name}</p><p className="text-xs text-gray-400">{((selectedFile?.size || 0) / 1024).toFixed(1)} KB</p></div></div>)}
                        </div>
                        <button aria-label="button" onClick={removeMediaPreview} className="text-gray-400 hover:text-white p-2"><XMarkIcon className="w-5 h-5" /></button>
                    </div>
                </div>
            )}

            {canWriteMessages ? (
                <form onSubmit={sendMessage} className="p-3 bg-[#202c33]">
                    <div className="max-w-3xl mx-auto flex items-end space-x-3">
                        <button aria-label="button" type="button" onClick={() => fileInputRef.current?.click()} className="text-gray-400 hover:text-white p-2" disabled={isSending}><PaperClipIcon className="w-6 h-6" /></button>
                        <input aria-label="button" ref={fileInputRef} type="file" className="hidden" accept="image/*,video/*,audio/*,.pdf,.doc,.docx" onChange={handleFileSelect} />
                        <div className="flex-1 bg-[#2a3942] rounded-lg border border-gray-600 focus-within:border-teal-500">
                            <textarea value={newMessage} onChange={(e) => { setNewMessage(e.target.value); handleTyping(); }} placeholder="Xabar..." rows={1} disabled={isSending} className="w-full bg-transparent border-0 resize-none py-3 px-4 text-white placeholder-gray-400 focus:outline-none max-h-32" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !isSending) { e.preventDefault(); sendMessage(e); } }} />
                        </div>
                        <button aria-label="button" type="button" className="text-gray-400 hover:text-white p-2" disabled={isSending}><FaceSmileIcon className="w-6 h-6" /></button>
                        {(newMessage.trim() || selectedFile) && (
                            <button type="submit" disabled={isSending} className="bg-teal-500 text-white p-3 rounded-full hover:bg-teal-600 disabled:opacity-50">
                                {isSending ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <PaperAirplaneIcon className="w-6 h-6" />}
                            </button>
                        )}
                    </div>
                </form>
            ) : (
                <div className="p-3 bg-[#202c33] text-center"><p className="text-gray-400 text-sm">Faqat o'qish uchun</p></div>
            )}
            {showMembersModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
                    <div className="bg-[#1f2c33] rounded-2xl w-11/12 max-w-md overflow-hidden shadow-2xl">
                        {/* Header */}
                        <div className="bg-[#1f2c33] p-4 border-b border-gray-700 flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <div className="relative">
                                    <img
                                        src={channel.avatar}
                                        alt={channel.name}
                                        className="w-12 h-12 rounded-full object-cover border-2 border-teal-500"
                                    />
                                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-[#1f2c33] flex items-center justify-center">
                                        <span className="text-xs font-bold">{members.length}</span>
                                    </div>
                                </div>
                                <div>
                                    <h2 className="text-xl font-medium text-white">{channel.name}</h2>
                                    <p className="text-sm text-gray-400">{onlineMembersCount} online</p>
                                </div>
                            </div>
                            {canManageMembers && (
                                <button
                                    aria-label="button"
                                    onClick={() => { setShowMembersModal(false); setShowAddMemberModal(true); }}
                                    className="bg-teal-500 hover:bg-teal-600 text-white p-2 rounded-full transition-colors"
                                >
                                    <UserGroupIcon className="w-5 h-5" />
                                </button>
                            )}
                        </div>

                        {/* Members List */}
                        <div className="max-h-96 overflow-y-auto">
                            <ul className="divide-y divide-gray-700">
                                {members.map((m) => (
                                    <li key={m.id} className="p-3 hover:bg-[#2a3942] transition-colors group">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-3 flex-1">
                                                <div className="relative">
                                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-blue-500 flex items-center justify-center text-white font-semibold text-lg">
                                                        {m.avatarUrl ? (
                                                            <img
                                                                src={m.avatarUrl}
                                                                alt={m.displayName}
                                                                className="w-12 h-12 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            m.displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                                                        )}
                                                    </div>
                                                    {onlineUsers.includes(m.id) && (
                                                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#1f2c33]" />
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-white font-medium">{m.displayName}</span>
                                                        {m.id === currentUser.id && (
                                                            <span className="text-xs text-gray-400">(Siz)</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center space-x-2 mt-1">
                                                        <span className={`text-xs px-2 py-1 rounded-full ${m.role === 'OWNER' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                                                            m.role === 'ADMIN' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                                                                'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                                            }`}>
                                                            {m.role === 'OWNER' ? 'Egasi' :
                                                                m.role === 'ADMIN' ? 'Admin' :
                                                                    'A\'zo'}
                                                        </span>
                                                        {onlineUsers.includes(m.id) && (
                                                            <span className="text-xs text-green-400">• Online</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Role Management */}
                                            {canManageMembers && m.id !== currentUser.id && currentUserRole === 'OWNER' && (
                                                <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {editingMemberId === m.id ? (
                                                        <div className="flex items-center space-x-2">
                                                            <select
                                                                aria-label="button"
                                                                value={newRole}
                                                                onChange={(e) => setNewRole(e.target.value)}
                                                                className="bg-[#2a3942] border border-gray-600 rounded-lg px-2 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                                                            >
                                                                <option value="MEMBER">A'zo</option>
                                                                <option value="ADMIN">Admin</option>
                                                            </select>
                                                            <button
                                                                aria-label="button"
                                                                onClick={() => handleUpdateMemberRole(m.id, newRole)}
                                                                className="bg-green-500 hover:bg-green-600 text-white p-1 rounded"
                                                            >
                                                                <CheckIcon className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                aria-label="button"
                                                                onClick={() => setEditingMemberId(null)}
                                                                className="bg-red-500 hover:bg-red-600 text-white p-1 rounded"
                                                            >
                                                                <XMarkIcon className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => {
                                                                setEditingMemberId(m.id);
                                                                setNewRole(m.role || 'MEMBER');
                                                            }}
                                                            className="text-gray-400 hover:text-white p-2 rounded-lg bg-[#2a3942] hover:bg-[#3d4b53] transition-colors"
                                                            title="Rolni o'zgartirish"
                                                        >
                                                            <DocumentIcon className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-gray-700">
                            <button
                                onClick={() => setShowMembersModal(false)}
                                className="w-full bg-teal-500 hover:bg-teal-600 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
                            >
                                <XMarkIcon className="w-5 h-5" />
                                <span>Yopish</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showAddMemberModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
                    <div className="bg-[#1f2c33] rounded-2xl w-11/12 max-w-md overflow-hidden shadow-2xl">
                        <div className="bg-[#1f2c33] p-4 border-b border-gray-700">
                            <h2 className="text-xl font-medium text-white flex items-center space-x-2">
                                <UserGroupIcon className="w-6 h-6 text-teal-400" />
                                <span>Yangi a'zo qo'shish</span>
                            </h2>
                        </div>
                        <div className="p-4">
                            <div className="mb-6">
                                <label className="block text-gray-300 text-sm mb-3 font-medium">Telefon raqam</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <span className="text-gray-400">+998</span>
                                    </div>
                                    <input
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        placeholder="90 123 45 67"
                                        className="w-full p-3 pl-16 rounded-lg bg-[#2a3942] border border-gray-600 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-colors"
                                    />
                                </div>
                                <p className="text-xs text-gray-400 mt-2">Telegram hisobiga bog'langan telefon raqamini kiriting</p>
                            </div>

                            <div className="flex justify-end space-x-3">
                                <button
                                    onClick={() => setShowAddMemberModal(false)}
                                    className="px-5 py-2.5 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                                >
                                    <XMarkIcon className="w-4 h-4" />
                                    <span>Bekor qilish</span>
                                </button>
                                <button
                                    onClick={handleAddMember}
                                    disabled={isAddingMember || !phoneNumber.trim()}
                                    className={`px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center space-x-2 ${isAddingMember || !phoneNumber.trim()
                                        ? 'bg-teal-400 cursor-not-allowed opacity-50'
                                        : 'bg-teal-500 hover:bg-teal-600'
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
    );
}