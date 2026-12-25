const express = require("express");
const db = require("../database");

const router = express.Router();

// Get all products
router.get("/", (req, res) => {
    const products = db.prepare(
        "SELECT * FROM products ORDER BY id DESC"
    ).all();

    res.json(products);
});

// Get product details
router.get("/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
            message: "Invalid product ID."
        });
    }

    const product = db.prepare(
        "SELECT * FROM products WHERE id = ?"
    ).get(id);

    if (!product) {
        return res.status(404).json({
            message: "Product not found."
        });
    }

    res.json(product);
});

module.exports = router;