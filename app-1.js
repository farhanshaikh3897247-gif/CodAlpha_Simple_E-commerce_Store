const API = "/api";

function money(value) {
    return "₹" + Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function getCart() {
    try {
        return JSON.parse(localStorage.getItem("shopease_cart")) || [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem("shopease_cart", JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const count = getCart().reduce(
        (sum, item) => sum + item.quantity, 0
    );

    document.querySelectorAll(".cart-count").forEach(el => {
        el.textContent = count;
    });
}

async function getCurrentUser() {
    try {
        const response = await fetch(`${API}/auth/me`);
        const data = await response.json();
        return data.user;
    } catch {
        return null;
    }
}

async function renderHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const user = await getCurrentUser();

    header.innerHTML = `
        <nav class="navbar">
            <a href="index.html" class="logo">ShopEase.</a>

            <div class="nav-links">
                <a href="index.html">Home</a>
                <a href="products.html">Products</a>
                <a href="cart.html">Cart (<span class="cart-count">0</span>)</a>
                ${user ? `
                    <a href="orders.html">My Orders</a>
                    <a href="#" id="logout-link">Logout</a>
                    <span>Hi, ${escapeHTML(user.name)}</span>
                ` : `
                    <a href="login.html">Login</a>
                    <a href="register.html">Register</a>
                `}
            </div>
        </nav>
    `;

    updateCartCount();

    const logout = document.getElementById("logout-link");

    if (logout) {
        logout.addEventListener("click", async (event) => {
            event.preventDefault();

            await fetch(`${API}/auth/logout`, {
                method: "POST"
            });

            location.href = "index.html";
        });
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

document.addEventListener("DOMContentLoaded", renderHeader);