"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";

interface Profile {
    fullName: string;
    username: string;
}

const Register = () => {
    const router = useRouter();
    const [step, setStep] = useState<number>(1);
    const [phoneNumber, setPhoneNumber] = useState<string>("");
    const [otp, setOtp] = useState<string[]>(["", "", "", "", ""]);
    const [profile, setProfile] = useState<Profile>({
        fullName: "",
        username: "",
    });
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const { setUser } = useAuthStore();

    // ✅ Agar token bo‘lsa, sahifaga kirish mumkin emas
    useEffect(() => {
        const token = localStorage.getItem("accessToken");
        if (token) router.replace("/");
    }, [router]);

    const getFullPhone = () => `+998${phoneNumber}`;

    const sendOtpVerificationCode = async () => {
        return await axios.post("http://localhost:3000/verification", {
            type: "register",
            phone: getFullPhone(),
        });
    };

    const verifyOtp = async () => {
        return await axios.post("http://localhost:3000/verification/verify", {
            type: "register",
            phone: getFullPhone(),
            otp: otp.join(""),
        });
    };

    // ✅ existUser bilan tekshirish
    const checkUserExistence = async () => {
        try {
            const { data } = await axios.get(
                `http://localhost:3000/auth/exist?phone=${encodeURIComponent(getFullPhone())}`
            );

            // Agar mavjud bo‘lsa, tokenni saqlaymiz va userni state-ga yozamiz
            localStorage.setItem("accessToken", data.accessToken);
            localStorage.setItem("refreshToken", data.refreshToken);
            setUser(data.safeUser);
            router.replace("/"); // mavjud user sahifaga o‘tadi

        } catch (error: any) {
            if (error.response?.status === 404) {
                // User topilmadi => profile step-ga o‘tamiz
                setStep(3);
            } else {
                console.error("existUser error:", error);
            }
        }
    };

    const registerUser = async () => {
        const res = await axios.post("http://localhost:3000/auth/register", {
            phone: getFullPhone(),
            otp: otp.join(""),
            fullName: profile.fullName,
            username: profile.username,
        });
        return res.data;
    };

    const handlePhoneSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!phoneNumber) return;
        setIsLoading(true);
        try {
            await sendOtpVerificationCode();
            setStep(2);
        } finally {
            setIsLoading(false);
        }
    };

    const handleOtpSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const otpCode = otp.join("");
        if (otpCode.length !== 5) return;

        setIsLoading(true);
        try {
            await verifyOtp();
            await checkUserExistence(); // ✅ OTP tasdiqlangandan keyin existUser tekshiradi
        } finally {
            setIsLoading(false);
        }
    };

    const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!profile.fullName) return;
        setIsLoading(true);
        try {
            const data = await registerUser();
            localStorage.setItem("accessToken", data.accessToken);
            localStorage.setItem("refreshToken", data.refreshToken);
            setUser(data.safeUser);
            router.replace("/"); // ✅ register tugagach sahifaga o‘tadi
        } finally {
            setIsLoading(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        if (!/^\d?$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        if (value && index < 4) {
            const nextInput = document.getElementById(`otp-${index + 1}`) as HTMLInputElement;
            if (nextInput) nextInput.focus();
        }
    };

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPhoneNumber(e.target.value.replace(/\D/g, ""));
    };

    const handleProfileChange =
        (field: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => {
            setProfile((prev) => ({ ...prev, [field]: e.target.value }));
        };

    return (
        <div className="flex justify-center items-center min-h-screen bg-[#111b21] text-white px-4">
            <div className="w-full max-w-md bg-[#202c33] rounded-2xl shadow-lg p-8">
                <div className="text-center mb-6">
                    <h1 className="text-3xl font-bold text-green-400">Telegram</h1>
                    <p className="text-gray-400 mt-2">
                        {step === 1 && "Create your account"}
                        {step === 2 && "Verify your phone"}
                        {step === 3 && "Your profile"}
                    </p>
                </div>

                {step === 1 && (
                    <form onSubmit={handlePhoneSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium mb-1">
                                Phone Number
                            </label>
                            <div className="flex space-x-2">
                                <span className="px-3 py-2 bg-[#2a3942] border border-gray-700 rounded-lg text-gray-300 flex items-center">
                                    +998
                                </span>
                                <input
                                    id="phone"
                                    type="tel"
                                    placeholder="90 123 45 67"
                                    value={phoneNumber}
                                    onChange={handlePhoneChange}
                                    required
                                    className="flex-1 px-3 py-2 bg-[#2a3942] border border-gray-700 rounded-lg placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading || phoneNumber.length !== 9}
                            className="w-full py-2 rounded-lg bg-green-500 hover:bg-green-600 transition-colors disabled:bg-gray-600 flex justify-center items-center"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                "NEXT"
                            )}
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleOtpSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Verification Code</label>
                            <p className="text-gray-400 text-sm mb-3">We have sent an SMS with the code to {getFullPhone()}</p>
                            <div className="flex justify-between space-x-2">
                                {otp.map((digit, index) => (
                                    <input
                                        aria-label="otp"
                                        key={index}
                                        id={`otp-${index}`}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleOtpChange(index, e.target.value)}
                                        className="w-10 h-12 text-center text-lg font-bold bg-[#2a3942] border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
                                    />
                                ))}
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading || otp.join("").length !== 5}
                            className="w-full py-2 rounded-lg bg-green-500 hover:bg-green-600 transition-colors disabled:bg-gray-600 flex justify-center items-center"
                        >
                            {isLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : "VERIFY"}
                        </button>
                    </form>
                )}

                {step === 3 && (
                    <form onSubmit={handleProfileSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="fullName" className="block text-sm font-medium mb-1">
                                Full Name
                            </label>
                            <input
                                id="fullName"
                                type="text"
                                placeholder="Enter your full name"
                                value={profile.fullName}
                                onChange={handleProfileChange("fullName")}
                                required
                                className="w-full px-3 py-2 bg-[#2a3942] border border-gray-700 rounded-lg placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                        </div>
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium mb-1">
                                Username (Optional)
                            </label>
                            <input
                                id="username"
                                type="text"
                                placeholder="Enter your username"
                                value={profile.username}
                                onChange={handleProfileChange("username")}
                                className="w-full px-3 py-2 bg-[#2a3942] border border-gray-700 rounded-lg placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading || !profile.fullName}
                            className="w-full py-2 rounded-lg bg-green-500 hover:bg-green-600 transition-colors disabled:bg-gray-600 flex justify-center items-center"
                        >
                            {isLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : "COMPLETE REGISTRATION"}
                        </button>
                    </form>
                )}

                <div className="text-center mt-6 text-gray-400 text-sm">
                    {step === 1 ? (
                        <p>
                            Already have an account entry phone?{" "}
                        </p>
                    ) : (
                        <p onClick={() => setStep(step - 1)} className="text-green-400 hover:underline cursor-pointer">
                            Go back
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Register;
