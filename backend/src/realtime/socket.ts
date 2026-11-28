import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";
import { getCorsOrigin } from "../middleware/security";
import { VisitorService } from "../modules/visitor/visitor.service";
import { DashboardRealtimeService } from "./dashboard";

export const initializeSocket = (server: HttpServer) => {
    const io = new Server(server, {
        cors: {
            origin: getCorsOrigin(),
            credentials: true,
        },
    });

    VisitorService.setVisitorSocketServer(io);
    DashboardRealtimeService.setDashboardSocketServer(io);

    io.on("connection", (socket) => {
        socket.on("dashboard:subscribe", () => {
            void socket.join("dashboard-overview");
        });

        socket.on("visitor:track", (payload) => {
            void VisitorService.trackVisitor(socket, payload);
        });

        socket.on("visitor:subscribe", () => {
            void socket.join("dashboard-visitors");
            void VisitorService.getVisitorSummary().then((summary) => {
                socket.emit("visitor:summary", summary);
            });
        });

        socket.on("disconnect", () => {
            void VisitorService.releaseVisitor(socket);
        });
    });

    return io;
};
