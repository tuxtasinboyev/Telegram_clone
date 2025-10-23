"use client";
import { useEffect, useState } from "react";
import { HiCog, HiFolder, HiMenu, HiUser } from "react-icons/hi";
import { HiChatBubbleLeftRight } from "react-icons/hi2";
import { MdGroups } from "react-icons/md";
import ChatBox from "../chat/ChatBox";
import SettingsModal from "../modal/SettingsModal";
import SideModal from "../modal/SideModal";
import User from "./user";
import ChannelChatBox from "../chat/ChannelChatBox";
import GroupChatBox from "../chat/group.chatBox";

type ChatFilter = "all" | "private" | "group" | "channel";

export default function Main() {
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [theme, setTheme] = useState<"dark" | "light">("dark");
    const [bgImage, setBgImage] = useState<string>("");
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [isSideModalOpen, setIsSideModalOpen] = useState(false);
    const [me, setMe] = useState<any>(null);
    const [chatFilter, setChatFilter] = useState<ChatFilter>("all"); // 🔹 Filter state

    // 🔹 Foydalanuvchini olish
    useEffect(() => {
        const token = localStorage.getItem("accessToken");
        if (!token) return;

        fetch("http://localhost:3000/users/getMe", {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then((res) => res.json())
            .then((data) => {
                console.log("Me:", data);
                setMe(data);
            })
            .catch((err) => console.error("getMe error:", err));
    }, []);

    // 🔹 LocalStorage dan background olish
    useEffect(() => {
        const savedBg = localStorage.getItem("bgImage");
        if (savedBg) setBgImage(savedBg);

        const onStorage = () => {
            const newBg = localStorage.getItem("bgImage");
            setBgImage(newBg || "");
        };
        window.addEventListener("storage", onStorage);

        return () => window.removeEventListener("storage", onStorage);
    }, []);

    return (
        <div>
            <main className="flex bg-[#0f1f27]">
                {/* Chap Panel */}
                <section className="flex">
                    <div className="flex flex-col p-5 h-screen justify-between bg-[#0f1f27] text-white">
                        {/* Yuqoridagi ikonlar */}
                        <div className="flex flex-col gap-10">
                            <div className="flex justify-center">
                                <HiMenu
                                    className="w-8 h-8 text-white cursor-pointer"
                                    onClick={() => setIsSideModalOpen(true)}
                                />
                            </div>

                            {/* All Chats */}
                            <div
                                className="flex flex-col items-center cursor-pointer"
                                onClick={() => setChatFilter("all")}
                            >
                                <HiChatBubbleLeftRight
                                    className={`w-8 h-8 transition ${chatFilter === "all"
                                            ? "text-blue-500"
                                            : "text-gray-400 hover:text-white"
                                        }`}
                                />
                                <h1 className={`text-sm mt-1 ${chatFilter === "all" ? "text-blue-500" : ""
                                    }`}>
                                    All Chats
                                </h1>
                            </div>

                            {/* Private */}
                            <div
                                className="flex flex-col items-center cursor-pointer"
                                onClick={() => setChatFilter("private")}
                            >
                                <HiUser
                                    className={`w-8 h-8 transition ${chatFilter === "private"
                                            ? "text-green-500"
                                            : "text-gray-400 hover:text-white"
                                        }`}
                                />
                                <h1 className={`text-sm mt-1 ${chatFilter === "private" ? "text-green-500" : ""
                                    }`}>
                                    Private
                                </h1>
                            </div>

                            {/* Groups */}
                            <div
                                className="flex flex-col items-center cursor-pointer"
                                onClick={() => setChatFilter("group")}
                            >
                                <MdGroups
                                    className={`w-8 h-8 transition ${chatFilter === "group"
                                            ? "text-yellow-500"
                                            : "text-gray-400 hover:text-white"
                                        }`}
                                />
                                <h1 className={`text-sm mt-1 ${chatFilter === "group" ? "text-yellow-500" : ""
                                    }`}>
                                    Groups
                                </h1>
                            </div>

                            {/* Channels */}
                            <div
                                className="flex flex-col items-center cursor-pointer"
                                onClick={() => setChatFilter("channel")}
                            >
                                <HiFolder
                                    className={`w-8 h-8 transition ${chatFilter === "channel"
                                            ? "text-purple-500"
                                            : "text-gray-400 hover:text-white"
                                        }`}
                                />
                                <h1 className={`text-sm mt-1 ${chatFilter === "channel" ? "text-purple-500" : ""
                                    }`}>
                                    Channels
                                </h1>
                            </div>

                            {/* Settings */}
                            <div
                                className="flex flex-col items-center cursor-pointer"
                                onClick={() => setIsModalOpen(true)}
                            >
                                <HiCog className="w-8 h-8 text-gray-400 hover:text-white transition" />
                                <h1 className="text-sm mt-1">Settings</h1>
                            </div>

                            {/* Settings Modal */}
                            <SettingsModal
                                isOpen={isModalOpen}
                                onClose={() => setIsModalOpen(false)}
                                setBgImage={setBgImage}
                            />
                        </div>
                    </div>

                    {/* Side Modal */}
                    <SideModal
                        isOpen={isSideModalOpen}
                        onClose={() => setIsSideModalOpen(false)}
                        user={{
                            name: "",
                            avatar: "",
                        }}
                    />

                    {/* User panel (Chats list) - Filter prop bilan */}
                    <User
                        onSelectUser={setSelectedUser}
                        chatFilter={chatFilter}
                    />
                </section>

                {/* Chat Body Section */}
                <section
                    className="min-h-screen w-full flex-1"
                    style={{
                        backgroundImage: bgImage ? `url(${bgImage})` : undefined,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                    }}
                >
                    {selectedUser && me ? (
                        selectedUser.type === "private" ? (
                            <ChatBox
                                currentUser={me}
                                chatUser={selectedUser.user}
                                chatId={selectedUser.chatId}
                            />
                        ) : selectedUser.type === "group" ? (
                            <GroupChatBox
                                currentUser={me}
                                group={selectedUser.group}
                                chatId={selectedUser.chatId}
                            />
                        ) : (
                            <ChannelChatBox
                                currentUser={me}
                                channel={selectedUser.channel}
                                chatId={selectedUser.chatId}
                            />
                        )
                    ) : (
                        <div className="flex items-center justify-center h-full text-gray-400">
                            <p>Select a chat or channel</p>
                        </div>
                    )}

                </section>
            </main>
        </div>
    );
}