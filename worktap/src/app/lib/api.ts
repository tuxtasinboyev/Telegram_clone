import axios from "axios"

const API_BASE_URL = "http://localhost:3000"

export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
})

if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken")
    if (token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`
    }
}

export const setAuthToken = (token: string) => {
    if (typeof window !== "undefined") {
        localStorage.setItem("accessToken", token)
    }
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`
}

export const removeAuthToken = () => {
    if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken")
    }
    delete api.defaults.headers.common["Authorization"]
}
