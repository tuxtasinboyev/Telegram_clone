import { io, type Socket } from "socket.io-client"

let socket: Socket | null = null

export const initializeSocket = (userId: string, deviceId: string) => {
    if (socket?.connected) return socket

    socket = io("http://localhost:3000", {
        query: { userId, deviceId },
        transports: ["websocket"],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
    })

    socket.on("connect", () => {
        console.log("[v0] Socket connected:", socket?.id)
    })

    socket.on("disconnect", () => {
        console.log("[v0] Socket disconnected")
    })

    socket.on("connect_error", (error) => {
        console.error("[v0] Socket connection error:", error)
    })

    return socket
}

export const getSocket = () => socket

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect()
        socket = null
    }
}
