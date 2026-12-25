const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// Database folder location
const dbFolder = path.join(__dirname, "../database");

// Create folder if it doesn't exist
if (!fs.existsSync(dbFolder)) {
    fs.mkdirSync(dbFolder);
}

// Connect to database
const db = new Database(
    path.join(dbFolder, "shop.db")
);

// Create users table
db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
);
`);

// Create products table
db.exec(`
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image TEXT,
    category TEXT
);
`);

// Create orders table
db.exec(`
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

// Create order items table
db.exec(`
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);
`);

// Insert sample products
const count = db.prepare(
    "SELECT COUNT(*) AS total FROM products"
).get();

if (count.total === 0) {
    const insert = db.prepare(`
        INSERT INTO products
        (name, description, price, image, category)
        VALUES (?, ?, ?, ?, ?)
    `);

    insert.run(
    "Wireless Headphones",
    "High quality wireless headphones.",
    1499,
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
    "Electronics"
);

insert.run(
    "Smart Watch",
    "Modern smartwatch with fitness tracking.",
    2499,
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    "Electronics"
);

insert.run(
    "Running Shoes",
    "Comfortable everyday running shoes.",
    1999,
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
    "Fashion"
);

insert.run(
    "Backpack",
    "Stylish backpack for everyday use.",
    999,
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
    "Fashion"
);

insert.run(
    "Bluetooth Speaker",
    "Portable speaker with clear sound.",
    1299,
    "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500",
    "Electronics"
);
}
// Update images for existing products
const updateImage = db.prepare(
    "UPDATE products SET image = ? WHERE name = ?"
);

updateImage.run(
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
    "Wireless Headphones"
);

updateImage.run(
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    "Smart Watch"
);

updateImage.run(
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
    "Running Shoes"
);

updateImage.run(
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
    "Backpack"
);

updateImage.run(
    "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500",
    "Bluetooth Speaker"
);

console.log("Database connected successfully!");

module.exports = db;