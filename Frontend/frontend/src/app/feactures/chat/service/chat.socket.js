
// import { io } from "socket.io-client";

// export const socketconnection = () => {

//     const socket = io("http://localhost:3000", {
//         withCredentials: true
//     });

//     socket.on("connect", () => {
//         console.log("connected to socket io server");
//     });

// };

import { io } from "socket.io-client";

export const socketconnection = () => {
    const API_URL = import.meta.env.VITE_API_URL
        || (import.meta.env.DEV ? "http://localhost:3000" : "https://perplexity-chat-app.onrender.com");
    const socket = io(API_URL, {
        withCredentials: true
    });

    socket.on("connect", () => {
        console.log("Connected to Socket.IO server");
    });

    socket.on("connect_error", (error) => {
        console.error("Socket connection error:", error.message);
    });

    return socket;
};
