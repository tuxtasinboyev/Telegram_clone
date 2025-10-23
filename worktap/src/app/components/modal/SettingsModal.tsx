"use client";
import { useRouter } from "next/navigation";
import { ChangeEvent } from "react";
import { FaImage, FaSignOutAlt } from "react-icons/fa";

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    setBgImage: (img: string) => void;
}

export default function SettingsModal({
    isOpen,
    onClose,
    setBgImage,
}: SettingsModalProps) {

    if (!isOpen) return null;
    const router = useRouter()

    // 🔹 Rasm yuklash
    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                localStorage.setItem("bgImage", result);
                setBgImage(result);
                onClose(); // avtomatik yopiladi
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <>
            {/* Qoraytiruvchi fon */}
            {/* <div
                className="fixed inset-0 bg-black bg-opacity-50 z-40"
                onClick={onClose}
            ></div> */}

            {/* 🔹 Pastdan chiqadigan panel */}
            <div
                className="w-[300px] fixed bottom-65 left-0 right-0 bg-[#1a2c33] rounded-t-xl p-5 z-50 transition-transform animate-slide-up"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-5">
                    <h2 className="text-xl font-bold text-white">Settings</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white"
                    >
                        ✖
                    </button>
                </div>

                {/* Rasm yuklash */}
                <div className="bg-[#293e49] p-3 rounded-lg mb-4 flex items-center justify-between hover:bg-[#324a56] transition">
                    <label
                        htmlFor="bgUpload"
                        className="flex items-center gap-2 text-white cursor-pointer"
                    >
                        <FaImage className="text-blue-400" />
                        <span>Upload Background</span>
                    </label>
                    <input
                        type="file"
                        id="bgUpload"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                    />
                </div>

                {/* Logout */}
                <div onClick={() => {
                    localStorage.removeItem('accessToken')
                    router.push('/register')
                }} className="flex items-center justify-between bg-[#293e49] p-3 rounded-lg cursor-pointer hover:bg-[#324a56] transition">
                    <span className="text-white">Log out</span>
                    <FaSignOutAlt className="text-red-400" />
                </div>
            </div>
        </>
    );
}
