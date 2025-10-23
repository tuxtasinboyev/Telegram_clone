"use client";
import { useEffect, useRef, useState } from "react";

interface User {
    id: string;
    phone: string;
    username?: string;
    displayName?: string;
    avatarUrl?: string;
    isOnline?: boolean;
}

interface ChatMember {
    id: string;
    userId: string;
    user: User;
    role: string;
    joinedAt: string;
}

interface ChatType {
    id: string;
    type: string;
    title?: string;
    description?: string;
    photoUrl?: string;
    createdById?: string;
    createdAt: string;
    update_at: string;
    members: ChatMember[];
}

type SelectedChat =
    | { type: "private"; chatId: string; user: User }
    | { type: "channel"; chatId: string; channel: { id: string; name?: string; description?: string; avatar?: string } }
    | { type: "group"; chatId: string; group: { id: string; name?: string; description?: string; avatar?: string } };

type ChatFilter = "all" | "private" | "group" | "channel";

interface UserProps {
    onSelectUser: (data: SelectedChat) => void;
    chatFilter?: ChatFilter; // 🔹 Filter prop (optional)
}

interface ChatDisplayInfo {
    type: "private" | "group" | "channel";
    title: string;
    subtitle: string;
    avatar?: string;
    isOnline: boolean;
    user: User | null;
    color: string;
}

const Chats = ({ onSelectUser, chatFilter = "all" }: UserProps) => {
    const [chats, setChats] = useState<ChatType[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
    const [isRefreshing, setIsRefreshing] = useState(false);

    const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // 🔹 Chatlarni olish funksiyasi
    const fetchChats = async (isSilent = false) => {
        if (!isSilent) {
            setIsRefreshing(true);
        }

        try {
            const token = localStorage.getItem("accessToken");
            if (!token) {
                console.error("No access token found");
                return;
            }

            const res = await fetch("http://localhost:3000/chats", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                cache: 'no-cache'
            });

            if (res.ok) {
                const data = await res.json();
                console.log("Fetched chats:", data);

                setChats(prevChats => {
                    if (JSON.stringify(prevChats) === JSON.stringify(data)) {
                        return prevChats;
                    }
                    return data;
                });

                setLastUpdate(new Date());

                if (!currentUserId) {
                    try {
                        const userResponse = await fetch("http://localhost:3000/users/getMe", {
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                        });
                        if (userResponse.ok) {
                            const userData = await userResponse.json();
                            setCurrentUserId(userData.id);
                            console.log("Current user ID from /me:", userData.id);
                        } else {
                            const userIds = data.flatMap((chat: ChatType) =>
                                chat.members?.map(member => member.userId) || []
                            );
                            if (userIds.length > 0) {
                                const frequency: { [key: string]: number } = {};
                                userIds.forEach((id: string) => {
                                    frequency[id] = (frequency[id] || 0) + 1;
                                });
                                const mostFrequent = Object.keys(frequency).reduce((a, b) =>
                                    frequency[a] > frequency[b] ? a : b
                                );
                                setCurrentUserId(mostFrequent);
                                console.log("Current user ID inferred:", mostFrequent);
                            }
                        }
                    } catch (error) {
                        console.log("Could not get current user from /me endpoint");
                    }
                }
            } else {
                console.error("Chats fetch error", res.status);
            }
        } catch (err) {
            console.error("Error fetching chats", err);
        } finally {
            if (!isSilent) {
                setIsRefreshing(false);
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        fetchChats();
    }, []);

    useEffect(() => {
        pollingIntervalRef.current = setInterval(() => {
            fetchChats(true);
        }, 3000);

        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }
        };
    }, []);

    useEffect(() => {
        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
            }
        };
    }, []);

    const getAvatarColor = (id: string): string => {
        const colors = [
            "from-blue-500 to-blue-600",
            "from-green-500 to-green-600",
            "from-purple-500 to-purple-600",
            "from-pink-500 to-pink-600",
            "from-orange-500 to-orange-600",
            "from-teal-500 to-teal-600",
            "from-red-500 to-red-600",
            "from-indigo-500 to-indigo-600"
        ];
        const index = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
        return colors[index];
    };

    const getInitials = (name: string): string => {
        if (!name) return "U";
        return name
            .split(' ')
            .map(word => word.charAt(0))
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    // 🔹 Filter qilingan chatlar (chatFilter va search bilan)
    const filteredChats = chats.filter((chat) => {
        if (!currentUserId) return false;

        // 🔹 1. Chat type bo'yicha filter
        if (chatFilter !== "all") {
            const chatType = chat.type.toLowerCase();
            if (chatFilter === "private" && chatType !== "private") return false;
            if (chatFilter === "group" && chatType !== "group") return false;
            if (chatFilter === "channel" && chatType !== "channel") return false;
        }

        // 🔹 2. Search bo'yicha filter
        if (chat.type === "PRIVATE") {
            if (chat.title === "SaveMessage") {
                return true;
            }
            const otherMember = chat.members?.find((m) => m.userId !== currentUserId);
            if (!otherMember?.user) return false;

            const otherUser = otherMember.user;
            const searchTerm = search.toLowerCase();

            return (
                (otherUser.displayName?.toLowerCase() || '').includes(searchTerm) ||
                (otherUser.username?.toLowerCase() || '').includes(searchTerm) ||
                (otherUser.phone || '').includes(search)
            );
        }
        else if (chat.type === "GROUP" || chat.type === "CHANNEL") {
            return (chat.title?.toLowerCase() || '').includes(search.toLowerCase());
        }
        return false;
    });

    const getChatDisplayInfo = (chat: ChatType): ChatDisplayInfo | null => {
        if (!currentUserId) return null;

        if (chat.type === "PRIVATE") {
            if (chat.title === "SaveMessage" && chat.createdById === currentUserId) {
                const savedMessagesUser: User = {
                    id: currentUserId,
                    phone: "",
                    displayName: "Saved Messages",
                    username: "saved",
                    avatarUrl: chat.photoUrl,
                    isOnline: true
                };

                return {
                    type: "private",
                    title: "Saved Messages",
                    subtitle: "Your personal notes",
                    avatar: chat.photoUrl,
                    isOnline: true,
                    user: savedMessagesUser,
                    color: getAvatarColor(chat.id),
                };
            }
            const otherMember = chat.members?.find((m) => m.userId !== currentUserId);
            if (!otherMember?.user) return null;

            const otherUser = otherMember.user;

            const cleanUser: User = {
                id: otherUser.id,
                phone: otherUser.phone,
                username: otherUser.username,
                displayName: otherUser.displayName,
                avatarUrl: otherUser.avatarUrl,
                isOnline: otherUser.isOnline
            };

            const displayName = cleanUser.displayName || cleanUser.username || `User ${cleanUser.phone || 'Unknown'}`;
            const subtitle = cleanUser.username ? `@${cleanUser.username}` : (cleanUser.phone || 'No phone');
            const avatar = cleanUser.avatarUrl;
            const color = getAvatarColor(cleanUser.id);

            return {
                type: "private",
                title: displayName,
                subtitle: subtitle,
                avatar: avatar,
                isOnline: cleanUser.isOnline || false,
                user: cleanUser,
                color: color
            };
        } else {
            const chatType = chat.type.toLowerCase() as "group" | "channel";
            const color = getAvatarColor(chat.id);

            return {
                type: chatType,
                title: chat.title || "Unnamed Group",
                subtitle: `${chat.members?.length || 0} members`,
                avatar: chat.photoUrl,
                isOnline: false,
                user: null,
                color: color
            };
        }
    };

    const formatLastUpdate = (date: Date) => {
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diffInSeconds < 5) return "Just now";
        if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        return `${Math.floor(diffInSeconds / 3600)}h ago`;
    };

    // 🔹 Filter nomi
    const getFilterTitle = () => {
        switch (chatFilter) {
            case "all": return "All Chats";
            case "private": return "Private Chats";
            case "group": return "Groups";
            case "channel": return "Channels";
            default: return "Chats";
        }
    };

    if (loading) {
        return (
            <div className="bg-[#0b141a] text-white min-h-screen w-full max-w-md border-r border-[#222d34] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading chats...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[#0b141a] text-white min-h-screen w-full max-w-md border-r border-[#222d34]">
            {/* Header */}
            <div className="bg-[#202c33] px-4 py-4 sticky top-0 z-10 shadow-lg">
                <div className="flex items-center justify-between">
                    <h1 className="text-lg font-semibold text-white">{getFilterTitle()}</h1>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-xs text-green-400">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <span>Live</span>
                        </div>
                        <div className="text-xs text-gray-400">
                            {formatLastUpdate(lastUpdate)}
                        </div>
                        <button
                            onClick={() => fetchChats()}
                            disabled={isRefreshing}
                            className={`p-1 hover:bg-[#2a3942] rounded transition-colors ${isRefreshing ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                            title="Refresh chats"
                        >
                            {isRefreshing ? (
                                <div className="w-4 h-4 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="p-3 bg-[#202c33] border-b border-[#222d34]">
                <input
                    type="text"
                    className="w-full bg-[#2a3942] border-none rounded-lg py-3 px-4 text-white placeholder-gray-400 focus:outline-none focus:bg-[#222d34] focus:ring-2 focus:ring-teal-500 transition-all"
                    placeholder="Search or start new chat"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Chat list */}
            <div className="overflow-y-auto h-[calc(100vh-100px)] custom-scrollbar">
                {filteredChats.length > 0 ? (
                    filteredChats.map((chat) => {
                        const chatInfo = getChatDisplayInfo(chat);
                        if (!chatInfo) return null;

                        return (
                            <div
                                key={chat.id}
                                onClick={() => {
                                    if (chatInfo.type === "private" && chatInfo.user) {
                                        onSelectUser({
                                            type: "private",
                                            chatId: chat.id,
                                            user: chatInfo.user,
                                        });
                                    } else if (chatInfo.type === "channel") {
                                        onSelectUser({
                                            type: "channel",
                                            chatId: chat.id,
                                            channel: {
                                                id: chat.id,
                                                name: chat.title,
                                                description: chat.description,
                                                avatar: chat.photoUrl,
                                            },
                                        });
                                    } else if (chatInfo.type === "group") {
                                        onSelectUser({
                                            type: "group",
                                            chatId: chat.id,
                                            group: {
                                                id: chat.id,
                                                name: chat.title,
                                                description: chat.description,
                                                avatar: chat.photoUrl,
                                            },
                                        });
                                    }

                                }}
                                className="flex items-center gap-4 p-3 hover:bg-[#2a3942] cursor-pointer border-b border-[#222d34] transition-all duration-200 active:bg-[#324a56]"
                            >
                                {/* Avatar */}
                                <div className="relative flex-shrink-0">
                                    {chatInfo.avatar ? (
                                        <img
                                            src={chatInfo.avatar}
                                            alt={chatInfo.title}
                                            className="w-14 h-14 rounded-full object-cover border-2 border-[#2a3942]"
                                            onError={(e) => {
                                                const target = e.target as HTMLImageElement;
                                                target.style.display = 'none';
                                                const parent = target.parentElement;
                                                if (parent) {
                                                    const fallbackDiv = document.createElement('div');
                                                    fallbackDiv.className = `w-14 h-14 rounded-full bg-gradient-to-br ${chatInfo.color} border-2 border-[#2a3942] flex items-center justify-center text-white font-semibold text-lg`;
                                                    fallbackDiv.textContent = getInitials(chatInfo.title);
                                                    parent.appendChild(fallbackDiv);
                                                }
                                            }}
                                        />
                                    ) : (
                                        <div className={`w-14 h-14 rounded-full bg-gradient-to-br ${chatInfo.color} border-2 border-[#2a3942] flex items-center justify-center text-white font-semibold text-lg`}>
                                            {getInitials(chatInfo.title)}
                                        </div>
                                    )}

                                    {chatInfo.isOnline && (
                                        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#0b141a]" />
                                    )}
                                    {chatInfo.type !== "private" && (
                                        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-blue-500 rounded-full border-2 border-[#0b141a] flex items-center justify-center">
                                            <span className="text-xs">👥</span>
                                        </div>
                                    )}
                                </div>

                                {/* Chat info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-white font-semibold truncate text-base">
                                            {chatInfo.title}
                                        </h3>
                                        <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                                            {new Date(chat.update_at).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1 truncate">
                                        {chatInfo.subtitle}
                                        {chatInfo.type !== "private" && ` • ${chat.members?.length || 0} members`}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400 p-8 text-center">
                        <div className="text-6xl mb-4">💬</div>
                        <p className="text-gray-400 text-lg mb-2">No chats found</p>
                        <p className="text-gray-500 text-sm">
                            {search ? "Try different search terms" : `No ${chatFilter === "all" ? "" : chatFilter} chats available`}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Chats;