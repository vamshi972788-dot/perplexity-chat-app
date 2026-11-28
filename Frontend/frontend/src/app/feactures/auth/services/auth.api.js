
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL
    || (import.meta.env.DEV ? "http://localhost:3000" : "https://perplexity-chat-app.onrender.com");

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
})

export async function register({username,email,password}){

    const response = await api.post("/api/auth/register",{
        username,email,password
    })
    return response.data;
}

export async function login({email,password}){

    const response = await api.post("/api/auth/login",{
        email,password
    })
    return response.data;
}

export async function logout(){
    const response = await api.post("/api/auth/logout")
    return response.data;
}

export async function getme(){
    const response = await api.get("/api/auth/get-me")
    return response.data;
}