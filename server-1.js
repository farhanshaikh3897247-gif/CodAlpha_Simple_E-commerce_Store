const express = require("express");
const session = require("express-session");
const path = require("path");

require("./database");

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");

const app = express();
const PORT = 3000;

app.disable("x-powered-by");

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
    name: "shopease.sid",
    secret: process.env.SESSION_SECRET || "development-secret-change-before-deployment",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

// Frontend
app.use(express.static(
    path.join(__dirname, "../frontend")
));

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "../frontend/index.html")
    );
});

app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API route not found."
    });
});

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("ShopEase server is running!");
    console.log(`http://localhost:${PORT}`);
    console.log("--------------------------------");
});