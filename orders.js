const express = require("express");
const db = require("../database");

const router = express.Router();

function requireLogin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Please login first."
        });
    }

    next();
}

// Place an order
router.post("/", requireLogin, (req, res) => {
    try {
        const { items } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty."
            });
        }

        const normalized = new Map();

        for (const item of items) {
            const id = Number(item.productId);
            const quantity = Number(item.quantity);

            if (
                !Number.isInteger(id) || id < 1 ||
                !Number.isInteger(quantity) ||
                quantity < 1 || quantity > 20
            ) {
                return res.status(400).json({
                    message: "Invalid cart item."
                });
            }

            normalized.set(
                id,
                (normalized.get(id) || 0) + quantity
            );
        }

        const orderTransaction = db.transaction(() => {
            let total = 0;
            const orderProducts = [];

            for (const [id, quantity] of normalized) {
                if (quantity > 20) {
                    throw new Error("Maximum quantity is 20 per product.");
                }

                const product = db.prepare(
                    "SELECT * FROM products WHERE id = ?"
                ).get(id);

                if (!product) {
                    throw new Error("A product is no longer available.");
                }

                total += product.price * quantity;

                orderProducts.push({
                    id,
                    quantity,
                    price: product.price
                });
            }

            const order = db.prepare(`
                INSERT INTO orders (user_id, total)
                VALUES (?, ?)
            `).run(req.session.user.id, total);

            const insertItem = db.prepare(`
                INSERT INTO order_items
                (order_id, product_id, quantity, price)
                VALUES (?, ?, ?, ?)
            `);

            for (const item of orderProducts) {
                insertItem.run(
                    order.lastInsertRowid,
                    item.id,
                    item.quantity,
                    item.price
                );
            }

            return {
                orderId: order.lastInsertRowid,
                total
            };
        });

        const result = orderTransaction();

        res.status(201).json({
            message: "Order placed successfully!",
            ...result
        });

    } catch (error) {
        res.status(400).json({
            message: error.message || "Could not place order."
        });
    }
});

// Get logged-in user's order history
router.get("/", requireLogin, (req, res) => {
    const orders = db.prepare(`
        SELECT * FROM orders
        WHERE user_id = ?
        ORDER BY created_at DESC
    `).all(req.session.user.id);

    const getItems = db.prepare(`
        SELECT order_items.*, products.name, products.image
        FROM order_items
        JOIN products ON products.id = order_items.product_id
        WHERE order_items.order_id = ?
    `);

    const result = orders.map(order => ({
        ...order,
        items: getItems.all(order.id)
    }));

    res.json(result);
});

module.exports = router;