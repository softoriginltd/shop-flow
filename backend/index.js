import express from "express";
import application from "./dist/app.js";

const app = express();
app.use(application);

export default app;
