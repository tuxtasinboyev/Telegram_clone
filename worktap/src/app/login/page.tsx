"use client";

import { useState } from "react";
import Link from "next/link";

const Login = () => {
    const [phoneNumber, setPhoneNumber] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const handleLogin = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!phoneNumber) return;

        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            console.log("Login attempt with:", phoneNumber);
        }, 2000);
    };

    return (
        <div className="flex justify-center items-center min-h-screen bg-[#111b21] text-white px-4">
            <div className="w-full max-w-md bg-[#202c33] rounded-2xl shadow-lg p-8">
                {/* Header */}
                <div className="text-center mb-6">
                    <h1 className="text-3xl font-bold text-green-400">Telegram</h1>
                    <p className="text-gray-400 mt-2">Log in to your account</p>
                </div>

                {/* Form */}
                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label
                            htmlFor="phone"
                            className="block text-sm font-medium mb-1"
                        >
                            Phone Number
                        </label>
                        <div className="flex space-x-2">
                            <select
                                aria-label="country-code"
                                className="px-3 py-2 bg-[#2a3942] border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
                                defaultValue="+998"
                            >
                                <option>+998</option>
                            </select>
                            <input
                                id="phone"
                                type="tel"
                                placeholder="XX XXX XX XX"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                required
                                className="flex-1 px-3 py-2 bg-[#2a3942] border border-gray-700 rounded-lg placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || !phoneNumber}
                        className="w-full py-2 rounded-lg bg-green-500 hover:bg-green-600 transition-colors disabled:bg-gray-600 flex justify-center items-center"
                    >
                        {isLoading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            "NEXT"
                        )}
                    </button>
                </form>

                {/* Footer */}
                <div className="text-center mt-6 text-gray-400 text-sm">
                    <p>
                        Don&apos;t have an account?{" "}
                        <Link
                            href="/register"
                            className="text-green-400 hover:underline"
                        >
                            Register here
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
