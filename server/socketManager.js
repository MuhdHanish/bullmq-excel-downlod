let io = null;
const userSockets = new Map();

export function setIO(socketIO) {
    io = socketIO;
}

export function getIO() {
    return io;
}

export function getUserSockets() {
    return userSockets;
}

export function emitToUser(userId, event, data) {
    const socketId = userSockets.get(userId);
    if (socketId && io) {
        io.to(socketId).emit(event, data);
        console.log(`Emitted ${event} to user ${userId}`);
    } else {
        console.log(`User ${userId} not connected or IO not initialized`);
    }
}