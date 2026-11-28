import type { Server } from "socket.io";

let io: Server | null = null;

const setDashboardSocketServer = (server: Server) => {
    io = server;
};

const broadcastDashboardChanged = async () => {
    if (!io) return;

    io.to("dashboard-overview").emit("dashboard:changed");
};

export const DashboardRealtimeService = {
    broadcastDashboardChanged,
    setDashboardSocketServer,
};
