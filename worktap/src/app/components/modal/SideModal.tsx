"use client";
import { fechUserData } from "@/utils/helper";
import { Avatar, Box, Button, Dialog, DialogContent, DialogTitle, Typography } from "@mui/material";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import {
    HiChatAlt2,
    HiCog,
    HiOutlineBookmark,
    HiOutlineMoon,
    HiOutlinePhone,
    HiOutlineUsers,
    HiUser,
    HiUserGroup,
} from "react-icons/hi";
import { IoMdClose } from "react-icons/io";
import ContactModal from "./Create.contact";
import UserProfileModal from "./UserProfileModal";
import CreateChannelModal from "./create.channel"; // Yangi import
import CreateGroupModal from "./create.group";



interface User {
    name: string;
    avatar?: string;
    username?: string;
    bio?: string;
    phone?: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    user: User;
}

const DEFAULT_AVATAR = "https://www.gravatar.com/avatar/?d=mp";

export default function SideModal({ isOpen, onClose, user }: Props) {
    const modalRef = useRef<HTMLDivElement>(null);
    const [profileOpen, setProfileOpen] = useState(false);
    const [contactOpen, setContactOpen] = useState(false);
    const [channelOpen, setChannelOpen] = useState(false);
    const [mergedUser, setMergedUser] = useState<User>(user);
    const [groupOpen, setGroupOpen] = useState(false);
    const [savedMessageChat, setSavedMessageChat] = useState<any>(null);
    const [savedMessageOpen, setSavedMessageOpen] = useState(false);




    const mergeUser = (user: User) => {
        const stored = localStorage.getItem("telegram_user");
        const parsed = stored ? JSON.parse(stored) : {};
        return {
            name: user.name || parsed.name || "Unknown",
            avatar: user.avatar || parsed.avatar || DEFAULT_AVATAR,
            username: user.username || parsed.username || "",
            bio: user.bio || parsed.bio || "Hey there! I am using Telegram",
            phone: user.phone || parsed.phone || "",
        };
    };

    const handleSavedMessagesClick = async () => {
        const token = localStorage.getItem("accessToken");
        if (!token) {
            alert("Token topilmadi");
            return;
        }

        const saved = localStorage.getItem("saved_message_chat");
        if (saved) {
            const parsed = JSON.parse(saved);
            console.log("Saved message allaqachon mavjud:", parsed);
            setSavedMessageChat(parsed);
            setSavedMessageOpen(true); // 🔹 Modalni ochadi
            return;
        }

        try {
            const res = await axios.post(
                "http://localhost:3000/chats/save-message",
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );

            console.log("Yaratilgan Saved Message chat:", res.data);
            setSavedMessageChat(res.data);
            localStorage.setItem("saved_message_chat", JSON.stringify(res.data));

            setSavedMessageOpen(true); // 🔹 Yangi yaratilganidan keyin ham modal ochadi
        } catch (err) {
            console.error("Saved Message yaratishda xato:", err);
            alert("Xatolik yuz berdi");
        }
    };


    useEffect(() => {
        const getUser = async () => {
            try {
                const token = localStorage.getItem("accessToken");

                if (!token) {
                    window.location.href = "/register";
                    return;
                }

                const data = await fechUserData(token);

                setMergedUser({
                    name: data.displayName || "Unknown",
                    avatar: data.avatarUrl || DEFAULT_AVATAR,
                    username: data.username || "",
                    bio: data.bio || "Hey there! I am using Telegram",
                    phone: data.phone || "",
                });
            } catch (err) {
                console.error("Userni olishda xato:", err);
                window.location.href = "/register";
            }
        };

        if (isOpen) {
            getUser();
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        const handleClickOutside = (e: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
                // Faqat boshqa modal YO‘Q bo‘lsa, SideModal yopilsin
                if (!profileOpen && !contactOpen && !channelOpen && !groupOpen) {
                    onClose();
                }
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [onClose, profileOpen, contactOpen, channelOpen]);

    useEffect(() => {
        if (!isOpen) {
            setProfileOpen(false);
            setContactOpen(false);
            setChannelOpen(false);
        }
    }, [isOpen]);

    const handleCreateContact = (phone: string) => {
        console.log("Yangi kontakt yaratildi:", phone);
    };

    const handleCreateChannel = (channelData: any) => {
        console.log("Yangi kanal yaratildi:", channelData);
        // Bu yerda kanalni yaratish logikasini qo'shishingiz mumkin
        // Masalan, API ga so'rov yuborish
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex">
            {/* Side panel */}
            <div
                ref={modalRef}
                className="relative w-72 bg-[#0f1f27] text-white h-full shadow-lg z-50 flex flex-col justify-between"
            >
                <div>
                    {/* Close button */}
                    <div className="flex justify-end p-4">
                        <IoMdClose
                            className="w-6 h-6 cursor-pointer hover:text-red-400 transition-colors"
                            onClick={onClose}
                        />
                    </div>

                    {/* Profile */}
                    <div className="px-6 pb-4 border-b border-gray-700 flex items-center gap-4">
                        <img
                            src={mergedUser.avatar || DEFAULT_AVATAR}
                            alt={mergedUser.name}
                            className="w-12 h-12 rounded-full object-cover border-2 border-blue-500"
                        />

                        <div>
                            <h1 className="text-lg font-semibold">
                                {mergedUser.name}
                            </h1>
                            <p className="text-sm text-gray-400">Set Emoji Status</p>
                        </div>
                    </div>

                    {/* Menu items */}
                    <ul className="mt-4 space-y-2 px-4">
                        <li
                            className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group"
                            onClick={() => setProfileOpen(true)}
                        >
                            <HiUser className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">My Profile</span>
                        </li>
                        <li
                            className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group"
                            onClick={() => setGroupOpen(true)} // 🔹 Modal ochiladi
                        >
                            <HiUserGroup className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">New Group</span>
                        </li>

                        <li
                            className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group"
                            onClick={() => setChannelOpen(true)}
                        >
                            <HiOutlineUsers className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">New Channel</span>
                        </li>
                        <li
                            className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group"
                            onClick={() => setContactOpen(true)}
                        >
                            <HiChatAlt2 className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">New Contact</span>
                        </li>
                        <li className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group">
                            <HiOutlinePhone className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">Calls</span>
                        </li>
                        <li
                            className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group"
                            onClick={handleSavedMessagesClick} // ✅ Shu joyda ishlatamiz
                        >
                            <HiOutlineBookmark className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">Saved Messages</span>
                        </li>


                        <li className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group">
                            <HiCog className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">Settings</span>
                        </li>
                        <li className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-700 transition-all duration-200 group">
                            <HiOutlineMoon className="w-5 h-5 text-gray-400 group-hover:text-blue-400" />
                            <span className="group-hover:text-blue-400">Night Mode</span>
                        </li>
                    </ul>
                </div>

                {/* Footer */}
                <div className="text-xs text-gray-500 px-6 pb-4 border-t border-gray-700 pt-4">
                    Telegram Desktop<br />Version 6.1.3 – About
                </div>
            </div>
            <Dialog open={savedMessageOpen} onClose={() => setSavedMessageOpen(false)}>
                <DialogTitle>Saved Messages</DialogTitle>
                <DialogContent>
                    <Box display="flex" alignItems="center" gap={2} mb={2}>
                        <Avatar
                            src={mergedUser.avatar || DEFAULT_AVATAR}
                            alt={mergedUser.name}
                            sx={{ width: 56, height: 56 }}
                        />
                        <Box>
                            <Typography variant="h6">{mergedUser.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                                Your personal saved message space
                            </Typography>
                        </Box>
                    </Box>

                    {savedMessageChat ? (
                        <Typography variant="body2" color="text.secondary" mb={2}>
                            This chat already exists. You can open it anytime from your chat list.
                        </Typography>
                    ) : (
                        <Typography variant="body2" color="text.secondary" mb={2}>
                            Creating your saved messages chat...
                        </Typography>
                    )}

                    <Box display="flex" justifyContent="flex-end">
                        <Button onClick={() => setSavedMessageOpen(false)} variant="contained" color="primary">
                            Close
                        </Button>
                    </Box>
                </DialogContent>
            </Dialog>



            {/* Profile Modal */}
            {profileOpen && (
                <UserProfileModal
                    isOpen={profileOpen}
                    onClose={() => setProfileOpen(false)}
                    name={mergedUser.name}
                    avatar={mergedUser.avatar}
                    username={mergedUser.username}
                    bio={mergedUser.bio}
                    phone={mergedUser.phone}
                />
            )}

            {/* Contact Modal */}
            <ContactModal
                open={contactOpen}
                setOpen={setContactOpen}
                onCreate={handleCreateContact}
            />

            {/* Channel Modal */}
            <CreateChannelModal
                isOpen={channelOpen}
                onClose={() => setChannelOpen(false)}
                onCreateChannel={handleCreateChannel}
            />

            {/* Group Modal */}
            <CreateGroupModal
                isOpen={groupOpen}
                onClose={() => setGroupOpen(false)}
                onCreateGroup={(groupData) => {
                    console.log("Yangi guruh yaratildi:", groupData);
                    // Bu yerda xohlasa API refresh yoki chat listni yangilashni yozish mumkin
                }}

            />


        </div>
    );
}