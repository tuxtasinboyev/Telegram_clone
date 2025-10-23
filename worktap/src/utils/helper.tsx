import axios from "axios";

const DoubleTick = ({ color = "#00BFFF", size = 24 }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="inline-block"
    >
        {/* Birinchi tick */}
        <polyline points="2 14 7 19 14 10" />
        {/* Ikkinchi tick (parallel va biroz o‘ngroqda) */}
        <polyline points="6 16 11 21 20 10" />
    </svg>
);

export default DoubleTick;



export interface ChatBoxProps {
    user: {
        name: string;
        avatar?: string;
        role?: string;
        lastSeen?: string;
    };
}

export const fechUserData = async (token: string) => {
    const data = await axios.get('http://localhost:3000/users/getMe', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
    return data.data

}
// types/message.ts
export interface ApiMessage {
    id: string;
    chatId: string;
    senderId: string;
    receiverId: string | null;
    contentText: string | null;
    createdAt: string;
    editedAt: string | null;
    isDeleted: boolean;
    replyToMessageId: string | null;
    forwardedFromId: string | null;
    sequence: number;
    userId: string | null;
    attachments: Attachment[];
    sender: User;
    receiver: User | null;
}

export interface User {
    id: string
    displayName: string
    username: string | null
    avatarUrl: string | null
    phone?: string
    bio?: string
    role?: string
}

export interface Attachment {
    id: string
    messageId: string
    fileUrl: string
    fileType: string
}

export interface Message {
    id: string
    chatId: string
    senderId: string
    receiverId: string | null
    contentText: string | null
    createdAt: string
    editedAt: string | null
    isDeleted: boolean
    replyToMessageId: string | null
    forwardedFromId: string | null
    sequence: number
    attachments: Attachment[]
    sender: User
    receiver: User | null
    status?: "sending" | "sent" | "delivered" | "read" | "error" // ✅ Qo'shing
}



export async function createContactApi(phone: string) {
    const token = localStorage.getItem("accessToken"); 
    if (!token) throw new Error("User not authenticated");


    try {
        const response = await axios.post(
            `http://localhost:3000/contacts/${phone}`,
            {}, 
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        );

        return response.data; 
    } catch (error: any) {
        if (error.response) {
            throw new Error(error.response.data.message || "Failed to create contact");
        }
        throw new Error(error.message);
    }
}
// utils/helper.ts fayliga qo'shing
export interface SendMessagePayload {
    senderId: string
    receiverId?: string
    chatId: string
    contentText?: string
    replyToMessageId?: string
    forwardedFromId?: string
    files?: File[]
}
