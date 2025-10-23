"use client"

import type React from "react"

import { useChat } from "@/app/hooks/use-chat"
import type { Message, User } from "@/utils/helper"
import { useEffect, useRef, useState, type FormEvent } from "react"
import {
    FaCheckDouble,
    FaFile,
    FaImage,
    FaMicrophone,
    FaPaperPlane,
    FaPhone,
    FaRegCheckCircle,
    FaReply,
    FaSmile,
    FaUserCircle
} from "react-icons/fa"
import { IoClose } from "react-icons/io5"
import UserInfoSidebar from "../modal/UserInfoSidebar"
import axios from "axios";
import { IoTrash } from "react-icons/io5";
import Snackbar from '@mui/material/Snackbar';
import MuiAlert, { AlertProps } from '@mui/material/Alert';


interface ChatBoxProps {
    currentUser: User
    chatUser: User
    chatId: string
}

export default function ChatBox({ currentUser, chatUser, chatId }: ChatBoxProps) {
    // ✅ O'ZGARTIRISH: useChat dan yangi qiymatlarni olamiz
    const { messages, loading, connected, isTyping, onlineUsers, sendMessage, sendTypingStatus, clearMessages } = useChat(
        currentUser.id,
        chatId,
        chatUser.id
    )

    const [input, setInput] = useState("")
    const [replyingTo, setReplyingTo] = useState<Message | null>(null)
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [fullscreenImage, setFullscreenImage] = useState<string | null>(null)
    const [recording, setRecording] = useState(false)
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null) // ✅ YANGI
    const [showSidebar, setShowSidebar] = useState(false)
    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const [snackbarMessage, setSnackbarMessage] = useState("");
    const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error' | 'warning' | 'info'>('info');


    // ✅ O'ZGARTIRISH: chatUser online yoki yo'qligini tekshiramiz
    const isUserOnline = onlineUsers.has(chatUser.id)

    // Auto scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, isTyping]) // ✅ isTyping qo'shildi

    // ✅ YANGI: Input o'zgarganda typing yuborish
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInput(e.target.value)

        console.log("[ChatBox] Input changed, calling sendTypingStatus(true)") // ✅ QO'SHING

        // Typing true yuborish
        sendTypingStatus(true)

        // Agar 1 soniya yozilmasa, false yuborish
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current)
        }

        typingTimeoutRef.current = setTimeout(() => {
            console.log("[ChatBox] Typing timeout, calling sendTypingStatus(false)") // ✅ QO'SHING
            sendTypingStatus(false)
        }, 1000)
    }
    // Handle send message
    const handleSendMessage = async (e?: FormEvent) => {
        e?.preventDefault()

        if (!input.trim() && selectedFiles.length === 0) return

        const messageText = input.trim()
        const filesToSend = [...selectedFiles]
        const replyToId = replyingTo?.id || null

        // ✅ Typing to'xtatish
        sendTypingStatus(false)
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current)
        }

        // Inputni darhol tozalaymiz
        setInput("")
        setSelectedFiles([])
        setReplyingTo(null)

        try {
            // ✅ receiverId ni tekshiramiz
            if (!chatUser.id) {
                throw new Error("Foydalanuvchi ID si topilmadi")
            }

            console.log("📨 Xabar yuborilmoqda:", {
                receiverId: chatUser.id,
                chatId: chatId,
                textLength: messageText.length,
                fileCount: filesToSend.length
            })

            await sendMessage({
                senderId: currentUser.id,
                receiverId: chatUser.id, // ✅ Majburiy
                chatId,
                contentText: messageText || undefined,
                replyToMessageId: replyToId || undefined,
                files: filesToSend,
            })
        } catch (error: any) {
            console.error("[ChatBox] Xabar yuborishda xatolik:", error)

            const errorMessage = error.response?.data?.message || error.message || "Xabar yuborishda xatolik yuz berdi"
            setSnackbarMessage(errorMessage)
            setSnackbarSeverity("error")
            setSnackbarOpen(true)
        }
    }

    // Handle file selection
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        setSelectedFiles((prev) => [...prev, ...files])
    }

    // Remove selected file
    const removeFile = (index: number) => {
        setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
    }

    const handleSnackbarClose = (_event?: React.SyntheticEvent | Event, reason?: string) => {
        if (reason === 'clickaway') return;
        setSnackbarOpen(false);
    };

    // Start recording audio
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const recorder = new MediaRecorder(stream)
            const chunks: BlobPart[] = []

            recorder.ondataavailable = (e) => chunks.push(e.data)
            recorder.onstop = async () => {
                const audioBlob = new Blob(chunks, { type: "audio/webm" })
                const audioFile = new File([audioBlob], `audio-${Date.now()}.webm`, {
                    type: "audio/webm",
                })

                await sendMessage({
                    chatId: chatId,
                    senderId: currentUser.id,
                    receiverId: chatUser.id,
                    files: [audioFile],
                })

                stream.getTracks().forEach((track) => track.stop())
            }

            recorder.start()
            setMediaRecorder(recorder)
            setRecording(true)
        } catch (err) {
            console.error("[ChatBox] Microphone permission error:", err)
            alert("Mikrofon ruxsati kerak!")
        }
    }

    const getAvatarColor = (userId: string) => {
        const colors = [
            'bg-red-500',
            'bg-blue-500',
            'bg-green-500',
            'bg-yellow-500',
            'bg-purple-500',
            'bg-pink-500',
            'bg-indigo-500',
            'bg-teal-500',
            'bg-orange-500',
            'bg-cyan-500',
        ]

        // userId dan hash yaratish
        let hash = 0
        for (let i = 0; i < userId.length; i++) {
            hash = userId.charCodeAt(i) + ((hash << 5) - hash)
        }

        return colors[Math.abs(hash) % colors.length]
    }

    // Birinchi harfni olish
    const getInitials = (name: string) => {
        return name.charAt(0).toUpperCase()
    }
    // Stop recording
    const stopRecording = () => {
        if (mediaRecorder && recording) {
            mediaRecorder.stop()
            setRecording(false)
        }
    }

    // Add emoji
    const addEmoji = (emoji: string) => {
        setInput((prev) => prev + emoji)
        setShowEmojiPicker(false)
    }

    // Get status icon
    const getStatusIcon = (status?: string) => {
        switch (status) {
            case "sending":
                return <span className="text-gray-400 text-xs">⏳</span>
            case "sent":
                return <FaRegCheckCircle className="text-gray-400" size={12} />
            case "delivered":
                return <FaCheckDouble className="text-gray-400" size={12} />
            case "read":
                return <FaCheckDouble className="text-blue-400" size={12} />
            case "error":
                return <span className="text-red-400 text-xs">❌</span>
            default:
                return null
        }
    }

    // Render attachment
    const renderAttachment = (attachment: { fileUrl: string; fileType: string }) => {
        const fileUrl = attachment.fileUrl

        if (attachment.fileType === "image" || attachment.fileType.startsWith("image/")) {
            return (
                <img
                    src={fileUrl || "/placeholder.svg"}
                    alt="Yuborilgan rasm"
                    className="mt-2 rounded-xl max-h-80 shadow-lg object-cover w-full cursor-pointer"
                    onClick={() => setFullscreenImage(fileUrl)}
                />
            )
        }

        if (attachment.fileType === "video" || attachment.fileType.startsWith("video/")) {
            return <video controls src={fileUrl} className="mt-2 rounded-xl max-h-80 w-full" />
        }

        if (attachment.fileType === "audio" || attachment.fileType.startsWith("audio/")) {
            return <audio controls src={fileUrl} className="mt-2 w-full rounded-lg" />
        }

        return (
            <a href={fileUrl} download className="mt-2 flex items-center gap-2 text-blue-400 hover:underline">
                <FaFile size={16} />
                <span>Faylni yuklab olish</span>
            </a>
        )
    }

    // Group messages by date
    const groupMessagesByDate = (messages: Message[]) => {
        const groups: { [key: string]: Message[] } = {}

        messages.forEach(message => {
            const date = new Date(message.createdAt).toDateString()
            if (!groups[date]) {
                groups[date] = []
            }
            groups[date].push(message)
        })

        return groups
    }

    // Format date for display
    const formatDate = (dateString: string) => {
        const date = new Date(dateString)
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        if (date.toDateString() === today.toDateString()) {
            return "Bugun"
        } else if (date.toDateString() === yesterday.toDateString()) {
            return "Kecha"
        } else {
            return date.toLocaleDateString('uz-UZ', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            })
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-900">
                <p className="text-white">Xabarlar yuklanmoqda...</p>
            </div>
        )
    }

    const groupedMessages = groupMessagesByDate(messages)

    return (
        <div className="flex flex-col h-screen relative overflow-hidden bg-gray-900">
            {/* Background pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-800/20 via-gray-900/50 to-gray-900/80"></div>

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between bg-gradient-to-r from-gray-800 to-gray-900 p-4 border-b border-gray-700/50 shadow-2xl backdrop-blur-sm">
                <div
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => setShowSidebar(true)} // ✅ Avatar yoki ism bosilganda ochiladi
                >
                    <div className="relative">
                        {chatUser.avatarUrl ? (
                            <img
                                src={chatUser.avatarUrl}
                                alt={`${chatUser.displayName} avatari`}
                                className="w-12 h-12 rounded-full border-2 border-blue-500/50 shadow-lg object-cover"
                            />
                        ) : (
                            <div
                                className={`w-12 h-12 rounded-full border-2 border-blue-500/50 shadow-lg flex items-center justify-center text-white font-bold text-lg ${getAvatarColor(chatUser.id)}`}
                            >
                                {getInitials(chatUser.displayName)}
                            </div>
                        )}

                        {/* Online indicator */}
                        {isUserOnline && (
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900"></div>
                        )}
                    </div>

                    <div>
                        <h2 className="text-white font-bold text-lg">{chatUser.displayName}</h2>

                        {/* Typing yoki online status */}
                        <p className={`text-sm ${isTyping ? 'text-blue-400' : isUserOnline ? 'text-green-400' : 'text-gray-400'}`}>
                            {isTyping ? (
                                "yozmoqda..."
                            ) : isUserOnline ? (
                                <span className="flex items-center gap-1">
                                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                    onlayn
                                </span>
                            ) : (
                                "oflayn"
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 text-gray-300">
                    <button
                        aria-label="Foydalanuvchi profili"
                        onClick={() => setShowSidebar(true)}
                        className="p-2 rounded-full bg-gray-600/20 hover:bg-gray-600/30 transition-all duration-300 hover:scale-110"
                    >
                        <FaUserCircle size={18} />
                    </button>

                    {/* ✅ yangisi */}
                    <button
                        aria-label="Qo'ng'iroq qilish"
                        onClick={() => window.open(`tel:${chatUser.phone || "+998901234567"}`, "_self")}
                        className="p-2 rounded-full bg-green-600/20 hover:bg-green-600/30 transition-all duration-300 hover:scale-110"
                    >
                        <FaPhone size={16} />
                    </button>
                    <button
                        aria-label="Chat tarixini tozalash"
                        onClick={async () => {
                            if (!confirm("Hamma xabarlarni o'chirishni xohlaysizmi?")) return;

                            try {
                                const token = localStorage.getItem("accessToken");
                                if (!token) throw new Error("Access token topilmadi");

                                await axios.delete(`http://localhost:3000/messages/${chatUser.id}`, {
                                    headers: {
                                        Authorization: `Bearer ${token}`,
                                        "Content-Type": "application/json"
                                    },
                                    data: {
                                        receiverId: chatUser.id
                                    }
                                });

                                clearMessages();
                                setSnackbarMessage("Xabarlar o'chirildi!");
                                setSnackbarSeverity("success");
                                setSnackbarOpen(true);
                            } catch (error) {
                                console.error("Clear history error:", error);
                                setSnackbarMessage("Xabarlar o'chirildi!");
                                setSnackbarSeverity("success");
                                setSnackbarOpen(true);
                            }
                        }}
                        className="p-2 rounded-full bg-red-600/20 hover:bg-red-600/30 transition-all duration-300 hover:scale-110"
                    >
                        <IoTrash size={18} />
                    </button>
                </div>
            </div>


            {/* Messages */}
            <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-2">
                {Object.keys(groupedMessages).length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-400">
                        <p>Hozircha xabarlar yo'q. Birinchi xabarni yuboring!</p>
                    </div>
                ) : (
                    Object.entries(groupedMessages).map(([date, dateMessages]) => (
                        <div key={date}>
                            {/* Date separator */}
                            <div className="flex justify-center my-6">
                                <div className="bg-gray-700/50 px-3 py-1 rounded-full text-xs text-gray-300">
                                    {formatDate(date)}
                                </div>
                            </div>

                            {/* Messages for this date */}
                            {dateMessages.map((msg, index) => {
                                const isMe = msg.senderId === currentUser.id

                                const isSameSenderAsPrevious = index > 0 &&
                                    dateMessages[index - 1].senderId === msg.senderId
                                const isConsecutive = isSameSenderAsPrevious &&
                                    (new Date(msg.createdAt).getTime() - new Date(dateMessages[index - 1].createdAt).getTime()) < 300000

                                const repliedMessage = msg.replyToMessageId
                                    ? messages.find((m) => m.id === msg.replyToMessageId)
                                    : null

                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex ${isMe ? "justify-end" : "justify-start"} mb-1`}
                                    >
                                        <div
                                            className={`relative max-w-md p-3 rounded-2xl shadow-lg transition-all duration-300 ${isMe
                                                ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-md"
                                                : "bg-gradient-to-br from-gray-700 to-gray-800 text-gray-200 rounded-bl-md"
                                                } ${isConsecutive ? 'mt-0.5' : 'mt-3'}`}
                                        >
                                            {repliedMessage && (
                                                <div
                                                    className={`mb-2 p-2 rounded-lg border-l-4 ${isMe
                                                        ? "border-blue-300 bg-blue-500/20"
                                                        : "border-gray-400 bg-gray-600/20"
                                                        }`}
                                                >
                                                    <p className="text-xs opacity-80 truncate">
                                                        {repliedMessage.senderId === currentUser.id ? "Siz" : repliedMessage.sender.displayName}: {repliedMessage.contentText || "Media"}
                                                    </p>
                                                </div>
                                            )}

                                            {msg.contentText && (
                                                <p className="break-words whitespace-pre-wrap">{msg.contentText}</p>
                                            )}

                                            {msg.attachments && msg.attachments.map((attachment: any) => (
                                                <div key={attachment.id}>{renderAttachment(attachment)}</div>
                                            ))}

                                            <div className="flex items-center gap-2 mt-1 justify-end">
                                                <p className="text-xs opacity-70">
                                                    {new Date(msg.createdAt).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </p>
                                                {isMe && "status" in msg && getStatusIcon(msg.status)}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ))
                )}

                {/* ✅ YANGI: Typing indicator */}
                {isTyping && (
                    <div className="flex justify-start mb-1">
                        <div className="bg-gray-700 rounded-2xl px-4 py-3 flex items-center gap-2">
                            <div className="flex gap-1">
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-1"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-2"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-3"></span>
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Reply indicator */}
            {replyingTo && (
                <div className="relative z-10 bg-gray-800/80 border-t border-gray-700/50 p-3 backdrop-blur-sm">
                    <div className="flex items-center justify-between text-sm text-gray-300">
                        <div className="flex items-center gap-2">
                            <FaReply className="text-blue-400" size={14} />
                            <span>{replyingTo.sender.displayName} ga javob berish</span>
                            <p className="text-xs opacity-70 truncate max-w-xs">{replyingTo.contentText || "Media"}</p>
                        </div>
                        <button
                            aria-label="Javob berishni bekor qilish"
                            onClick={() => setReplyingTo(null)}
                            className="p-1 hover:bg-gray-700/50 rounded-full transition-colors"
                        >
                            <IoClose size={14} />
                        </button>
                    </div>
                </div>
            )}

            {/* Selected files preview */}
            {selectedFiles.length > 0 && (
                <div className="relative z-10 bg-gray-800/80 border-t border-gray-700/50 p-3">
                    <div className="flex gap-2 flex-wrap">
                        {selectedFiles.map((file, index) => (
                            <div key={index} className="relative bg-gray-700 rounded-lg p-2 flex items-center gap-2">
                                <span className="text-sm text-white truncate max-w-[150px]">{file.name}</span>
                                <button
                                    aria-label={`${file.name} faylni o'chirish`}
                                    onClick={() => removeFile(index)}
                                    className="text-red-400 hover:text-red-300"
                                >
                                    <IoClose size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Emoji Picker */}
            {showEmojiPicker && (
                <div className="absolute bottom-20 left-4 bg-gray-800 rounded-2xl p-4 shadow-2xl z-20 border border-gray-600">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-white text-sm">Emojilar</span>
                        <button
                            aria-label="Emoji panelini yopish"
                            onClick={() => setShowEmojiPicker(false)}
                            className="text-gray-400 hover:text-white"
                        >
                            <IoClose size={16} />
                        </button>
                    </div>
                    <div className="grid grid-cols-8 gap-1 max-h-60 overflow-y-auto">
                        {[
                            "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊",
                            "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙", "🥲", "😋", "😛", "😜",
                            "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐", "😑", "😶",
                            "😏", "😒", "🙄", "😬", "🤥", "😌", "😔", "😪", "🤤", "😴", "😷", "🤒",
                            "🤕", "🤢", "🤮", "🤧", "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "🥸",
                            "😎", "🤓", "🧐", "😕", "😟", "🙁", "☹️", "😮", "😯", "😲", "😳", "🥺",
                            "😦", "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣", "😞", "😓",
                            "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈", "👿", "💀", "☠️", "💩",
                            "🤡", "👹", "👺", "👻", "👽", "👾", "🤖", "😺", "😸", "😹", "😻", "😼",
                            "😽", "🙀", "😿", "😾",
                        ].map((emoji) => (
                            <button
                                key={emoji}
                                aria-label={`${emoji} emojisini qo'shish`}
                                onClick={() => addEmoji(emoji)}
                                className="p-2 hover:bg-gray-700 rounded-lg text-xl transition-colors hover:scale-110"
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Input area */}
            <div className="relative flex items-center gap-2 p-3 bg-gradient-to-t from-gray-900/95 to-gray-800/95 border-t border-gray-700/50 shadow-2xl backdrop-blur-sm">
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-label="Emoji panelini ochish"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="p-3 text-gray-400 hover:text-yellow-400 hover:bg-yellow-400/10 rounded-full transition-all duration-300"
                    >
                        <FaSmile size={18} />
                    </button>

                    <label
                        className="p-3 text-gray-400 hover:text-green-400 hover:bg-green-400/10 rounded-full transition-all duration-300 cursor-pointer"
                        aria-label="Fayl yuklash"
                    >
                        <FaImage size={18} />
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                            multiple
                            onChange={handleFileSelect}
                            className="hidden"
                            aria-label="Fayl tanlash"
                        />
                    </label>
                </div>

                <div className="flex-1 relative">
                    <input
                        type="text"
                        placeholder="Xabar yozing..."
                        className="w-full p-4 rounded-2xl bg-gray-700/50 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 border border-gray-600/50 backdrop-blur-sm pr-12"
                        value={input}
                        onChange={handleInputChange} // ✅ O'ZGARTIRILDI
                        onKeyPress={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault()
                                handleSendMessage()
                            }
                        }}
                        aria-label="Xabar matni"
                    />

                    <button
                        type="button"
                        aria-label={recording ? "Ovozli xabarni to'xtatish" : "Ovozli xabar yozish"}
                        onMouseDown={startRecording}
                        onMouseUp={stopRecording}
                        onTouchStart={startRecording}
                        onTouchEnd={stopRecording}
                        className={`absolute right-4 top-1/2 transform -translate-y-1/2 p-2 rounded-full transition-all duration-300 ${recording
                            ? "text-red-400 bg-red-400/20 animate-pulse"
                            : "text-gray-400 hover:text-red-400 hover:bg-red-400/10"
                            }`}
                    >
                        <FaMicrophone size={18} />
                    </button>
                </div>

                <button
                    type="button"
                    aria-label="Xabarni yuborish"
                    onClick={handleSendMessage}
                    disabled={!input.trim() && selectedFiles.length === 0}
                    className="p-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-blue-500/25 hover:scale-105 disabled:hover:scale-100"
                >
                    <FaPaperPlane size={18} />
                </button>
            </div>

            {/* Fullscreen image */}
            {fullscreenImage && (
                <div
                    className="fixed inset-0 bg-black/90 flex items-center justify-center z-[2000] cursor-pointer"
                    onClick={() => setFullscreenImage(null)}
                    aria-label="Rasmni yopish"
                >
                    <img
                        src={fullscreenImage || "/placeholder.svg"}
                        alt="Kattalashtirilgan rasm"
                        className="max-w-full max-h-full rounded-lg shadow-2xl object-contain"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
            {/* ✅ Sidebar chiqarish */}
            {showSidebar && (
                <UserInfoSidebar
                    user={{
                        name: chatUser.displayName,
                        avatar: chatUser.avatarUrl!,
                        phone: chatUser.phone || "+998 90 123 45 67", // agar phone bo‘lmasa default
                        username: chatUser.username || `@${chatUser.displayName.toLowerCase()}`,
                        bio: chatUser.bio || "Foydalanuvchi haqida qisqacha ma'lumot",
                        lastSeen: isUserOnline ? "Online" : "Last seen recently",
                        role: "FullStack Developer"
                    }}
                    onClose={() => setShowSidebar(false)}
                    onCallClick={() => console.log("Call bosildi")}
                    onVideoCallClick={() => console.log("Video Call bosildi")}
                />
            )}
        </div>
    )
}