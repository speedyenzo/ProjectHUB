const express = require("express");
const cors = require("cors");
const cookie = require("cookie-parser");
const app = express();

//configurations
app.use(express.json({ limit: "16kb" }));
app.use(express.static("public"));
app.use(cookie());

//cors configurations
app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    methods: ["GET", "POST", "DELETE", "PATCH", "PUT", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

//importing the routes
const HealthCheckRouter = require("./routers/healthcheck.routes.js");
const UserRouter = require("./routers/user.routers.js");

app.use("/api/v1/healthcheck", HealthCheckRouter);
app.use("/api/v1/auth", UserRouter);

module.exports = app;
