const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../database");

const router = express.Router();

router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        const existing = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(email.trim().toLowerCase());

        if (existing) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = db.prepare(`
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
        `).run(
            name.trim(),
            email.trim().toLowerCase(),
            hashedPassword
        );

        req.session.user = {
            id: result.lastInsertRowid,
            name: name.trim(),
            email: email.trim().toLowerCase()
        };

        res.status(201).json({
            message: "Registration successful!",
            user: req.session.user
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed."
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Enter email and password."
            });
        }

        const user = db.prepare(
            "SELECT * FROM users WHERE email = ?"
        ).get(email.trim().toLowerCase());

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({
                    message: "Login failed."
                });
            }

            req.session.user = {
                id: user.id,
                name: user.name,
                email: user.email
            };

            res.json({
                message: "Login successful!",
                user: req.session.user
            });
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed."
        });
    }
});

router.post("/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Logout failed."
            });
        }

        res.clearCookie("connect.sid");

        res.json({ message: "Logged out successfully." });
    });
});

router.get("/me", (req, res) => {
    res.json({
        user: req.session.user || null
    });
});

module.exports = router;