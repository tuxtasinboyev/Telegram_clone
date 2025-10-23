import { Dialog, Transition } from '@headlessui/react'
import {
    LockClosedIcon,
    PhotoIcon,
    UserGroupIcon,
    XMarkIcon
} from '@heroicons/react/24/outline'
import { Fragment, useRef, useState } from 'react'
import axios from 'axios'

interface CreateChannelModalProps {
    isOpen: boolean
    onClose: () => void
    onCreateChannel: (channelData: ChannelData) => void
}

export interface ChannelData {
    name: string
    description: string
    isPrivate: boolean
    avatar: File | null
}

export default function CreateChannelModal({
    isOpen,
    onClose,
    onCreateChannel
}: CreateChannelModalProps) {
    const [channelName, setChannelName] = useState('')
    const [description, setDescription] = useState('')
    const [isPrivate, setIsPrivate] = useState(false)
    const [avatar, setAvatar] = useState<File | null>(null)
    const [avatarPreview, setAvatarPreview] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string>('')
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert('Fayl hajmi 5MB dan kichik bo\'lishi kerak')
                return
            }
            setAvatar(file)
            const reader = new FileReader()
            reader.onload = (e) => {
                setAvatarPreview(e.target?.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const formData = new FormData()
            formData.append('title', channelName)
            formData.append('type', 'CHANNEL') // CHANNEL turi
            formData.append('description', description)

            // Agar rasm tanlangan bo'lsa
            if (avatar) {
                formData.append('photo', avatar)
            }

            // Token ni localStorage dan olish
            const token = localStorage.getItem('accessToken')

            if (!token) {
                throw new Error('Avtorizatsiya tokeni topilmadi. Iltimos, qaytadan kirish amalga oshiring.')
            }

            // API ga so'rov yuborish
            const response = await axios.post('http://localhost:3000/chats', formData, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                }
            })

            console.log('Kanal muvaffaqiyatli yaratildi:', response.data)

            // Parent komponentga ma'lumotlarni yuborish
            const channelData: ChannelData = {
                name: channelName,
                description,
                isPrivate,
                avatar
            }

            onCreateChannel(channelData)
            resetForm()

            // Muvaffaqiyatli yaratilgandan so'ng modalni yopish
            onClose()

        } catch (err: any) {
            console.error('Kanal yaratishda xato:', err)

            if (err.response?.data?.message) {
                setError(err.response.data.message)
            } else if (err.message) {
                setError(err.message)
            } else {
                setError('Kanal yaratishda xatolik yuz berdi. Iltimos, qaytadan urinib ko\'ring.')
            }
        } finally {
            setIsLoading(false)
        }
    }

    const resetForm = () => {
        setChannelName('')
        setDescription('')
        setIsPrivate(false)
        setAvatar(null)
        setAvatarPreview('')
        setError('')
    }

    const handleClose = () => {
        resetForm()
        onClose()
    }

    return (
        <Transition.Root show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={handleClose}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" />
                </Transition.Child>

                <div className="fixed inset-0 z-10 overflow-y-auto">
                    <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                            enterTo="opacity-100 translate-y-0 sm:scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                            leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                        >
                            <Dialog.Panel className="relative transform overflow-hidden rounded-2xl bg-[#1f2c33] text-white shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg">
                                {/* Header */}
                                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
                                    <div className="flex items-center space-x-3">
                                        <div className="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center">
                                            <UserGroupIcon className="w-4 h-4" aria-hidden="true" />
                                        </div>
                                        <Dialog.Title as="h3" className="text-lg font-semibold">
                                            Yangi kanal
                                        </Dialog.Title>
                                    </div>
                                    <button
                                        type="button"
                                        className="w-8 h-8 rounded-full hover:bg-gray-700 flex items-center justify-center transition-colors"
                                        onClick={handleClose}
                                        title="Yopish"
                                        aria-label="Modalni yopish"
                                        disabled={isLoading}
                                    >
                                        <XMarkIcon className="w-5 h-5" aria-hidden="true" />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="px-6 py-4">
                                    {/* Xato xabari */}
                                    {error && (
                                        <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg">
                                            <p className="text-red-300 text-sm">{error}</p>
                                        </div>
                                    )}

                                    {/* Avatar upload section */}
                                    <div className="flex flex-col items-center mb-6">
                                        <div className="relative mb-4">
                                            {avatarPreview ? (
                                                <div className="relative">
                                                    <img
                                                        className="w-24 h-24 rounded-full object-cover border-4 border-teal-500"
                                                        src={avatarPreview}
                                                        alt="Kanal avatari"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="absolute -bottom-2 -right-2 w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center hover:bg-teal-600 transition-colors"
                                                        title="Rasmni almashtirish"
                                                        aria-label="Rasmni almashtirish"
                                                        disabled={isLoading}
                                                    >
                                                        <PhotoIcon className="w-4 h-4" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="w-24 h-24 rounded-full bg-gray-600 flex flex-col items-center justify-center border-2 border-dashed border-gray-500 hover:border-teal-500 transition-colors"
                                                    title="Rasm yuklash"
                                                    aria-label="Kanal uchun rasm yuklash"
                                                    disabled={isLoading}
                                                >
                                                    <PhotoIcon className="w-8 h-8 text-gray-400 mb-1" aria-hidden="true" />
                                                    <span className="text-xs text-gray-400">Rasm</span>
                                                </button>
                                            )}
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                className="hidden"
                                                accept="image/*"
                                                onChange={handleAvatarChange}
                                                aria-label="Rasm faylini tanlash"
                                                disabled={isLoading}
                                            />
                                        </div>
                                        <p className="text-sm text-gray-400 text-center">
                                            Kanal uchun profil rasmini qo'ying
                                        </p>
                                    </div>

                                    {/* Channel name */}
                                    <div className="mb-6">
                                        <label htmlFor="channel-name" className="block text-sm font-medium text-gray-300 mb-2">
                                            Kanal nomi *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                id="channel-name"
                                                required
                                                value={channelName}
                                                onChange={(e) => setChannelName(e.target.value)}
                                                className="w-full bg-[#2a3942] border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-colors disabled:opacity-50"
                                                placeholder="Kanal nomini kiriting"
                                                aria-required="true"
                                                disabled={isLoading}
                                            />
                                        </div>
                                    </div>

                                    {/* Description */}
                                    <div className="mb-6">
                                        <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                                            Tavsif (ixtiyoriy)
                                        </label>
                                        <textarea
                                            id="description"
                                            rows={3}
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            className="w-full bg-[#2a3942] border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-colors resize-none disabled:opacity-50"
                                            placeholder="Kanal haqida qisqacha tavsif"
                                            aria-label="Kanal tavsifi"
                                            disabled={isLoading}
                                        />
                                    </div>

                                    {/* Privacy settings */}
                                    <div className="mb-6 p-4 bg-[#2a3942] rounded-lg border border-gray-600">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center space-x-3">
                                                <LockClosedIcon className="w-5 h-5 text-gray-400" aria-hidden="true" />
                                                <div>
                                                    <span className="text-sm font-medium text-white">Maxfiy kanal</span>
                                                    <p className="text-xs text-gray-400">
                                                        {isPrivate
                                                            ? 'Faqat taklif qilinganlar qo\'shiladi'
                                                            : 'Hamma qo\'shilishi mumkin'
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                aria-label={isPrivate ? "Maxfiy kanal yoqilgan" : "Maxfiy kanal o'chirilgan"}
                                                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-[#1f2c33] ${isPrivate ? 'bg-teal-500' : 'bg-gray-600'
                                                    } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                onClick={() => !isLoading && setIsPrivate(!isPrivate)}
                                                disabled={isLoading}
                                            >
                                                <span
                                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isPrivate ? 'translate-x-5' : 'translate-x-0'
                                                        }`}
                                                />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Info text */}
                                    <div className="text-xs text-gray-400 mb-6 leading-relaxed">
                                        Kanal yordamida cheklanmagan obunachilar soniga ega bo'lgan xabarlarni targ'ib qilishingiz mumkin.
                                        Kanal nomi, rasmi va tavsifini sozlashingiz mumkin.
                                    </div>

                                    {/* Action buttons */}
                                    <div className="flex space-x-3">
                                        <button
                                            type="button"
                                            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                            onClick={handleClose}
                                            title="Kanal yaratishni bekor qilish"
                                            disabled={isLoading}
                                        >
                                            Bekor qilish
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={!channelName.trim() || isLoading}
                                            className="flex-1 bg-teal-500 hover:bg-teal-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
                                            title={!channelName.trim() ? "Kanal nomini kiriting" : "Kanalni yaratish"}
                                            aria-label="Kanalni yaratish"
                                        >
                                            {isLoading ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                                                    Yaratilmoqda...
                                                </>
                                            ) : (
                                                'Kanal yaratish'
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition.Root>
    )
}