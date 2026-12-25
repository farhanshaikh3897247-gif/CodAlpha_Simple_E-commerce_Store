const cartContent = document.getElementById("cart-content");
const checkoutContent = document.getElementById("checkout-content");
const ordersList = document.getElementById("orders-list");

let cartProducts = [];

async function fetchCartProducts() {
    const response = await fetch("/api/products");

    if (!response.ok) {
        throw new Error("Could not load products.");
    }

    return response.json();
}

async function loadCart() {
    if (!cartContent) return;

    try {
        const cart = getCart();
        const products = await fetchCartProducts();

        cartProducts = cart.map(item => {
            const product = products.find(
                p => p.id === item.productId
            );

            return product ? {
                ...product,
                quantity: item.quantity
            } : null;
        }).filter(Boolean);

        // Remove products no longer available
        const validIds = new Set(cartProducts.map(p => p.id));

        saveCart(cart.filter(item => validIds.has(item.productId)));

        if (cartProducts.length === 0) {
            cartContent.innerHTML = `
                <div class="empty-state">
                    <h2>Your cart is empty 🛒</h2>
                    <p>Start shopping and add your favourite products.</p>
                    <a href="products.html" class="btn">Shop Now</a>
                </div>
            `;
            return;
        }

        renderCart();

    } catch (error) {
        cartContent.textContent = "Unable to load your cart.";
    }
}

function renderCart() {
    cartContent.innerHTML = `
        ${cartProducts.map(product => `
            <div class="cart-item">
                <img src="${escapeHTML(product.image || "")}"
                     alt="${escapeHTML(product.name)}"
                     onerror="this.src='https://placehold.co/200x200?text=Product'">

                <div class="cart-item-info">
                    <h3>${escapeHTML(product.name)}</h3>
                    <p>${money(product.price)}</p>
                    <p>Subtotal: ${money(product.price * product.quantity)}</p>
                </div>

                <input type="number" min="1" max="20"
                    value="${product.quantity}"
                    class="cart-quantity"
                    data-id="${product.id}">

                <button class="remove-btn"
                    data-id="${product.id}">Remove</button>
            </div>
        `).join("")}

        <div class="cart-summary">
            <h2>Order Summary</h2>
            <h3>Total: ${money(getCartTotal())}</h3>
            <a href="checkout.html" class="btn">Proceed to Checkout</a>
        </div>
    `;

    cartContent.querySelectorAll(".cart-quantity").forEach(input => {
        input.addEventListener("change", () => {
            const quantity = Number(input.value);
            const id = Number(input.dataset.id);

            if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
                alert("Enter quantity between 1 and 20.");
                loadCart();
                return;
            }

            const cart = getCart();
            const item = cart.find(p => p.productId === id);

            if (item) item.quantity = quantity;

            saveCart(cart);
            loadCart();
        });
    });

    cartContent.querySelectorAll(".remove-btn").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.dataset.id);

            saveCart(
                getCart().filter(item => item.productId !== id)
            );

            loadCart();
        });
    });
}

function getCartTotal() {
    return cartProducts.reduce(
        (sum, product) => sum + product.price * product.quantity,
        0
    );
}

async function loadCheckout() {
    if (!checkoutContent) return;

    try {
        const cart = getCart();

        if (cart.length === 0) {
            checkoutContent.innerHTML = `
                <div class="empty-state">
                    <h2>Your cart is empty.</h2>
                    <a href="products.html" class="btn">Shop Now</a>
                </div>
            `;
            return;
        }

        const user = await getCurrentUser();

        if (!user) {
            checkoutContent.innerHTML = `
                <div class="empty-state">
                    <h2>Please login to continue.</h2>
                    <a href="login.html" class="btn">Login</a>
                </div>
            `;
            return;
        }

        const products = await fetchCartProducts();

        const validItems = cart.map(item => ({
            ...item,
            product: products.find(p => p.id === item.productId)
        }));

        if (validItems.some(item => !item.product)) {
            throw new Error("Some products are unavailable. Please check your cart.");
        }

        const total = validItems.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0
        );

        checkoutContent.innerHTML = `
            <div class="cart-summary">
                <h2>Customer Details</h2>
                <p>Name: ${escapeHTML(user.name)}</p>
                <p>Email: ${escapeHTML(user.email)}</p>

                <h2 style="margin-top:20px;">Order Summary</h2>

                ${validItems.map(item => `
                    <p>${escapeHTML(item.product.name)}
                    × ${item.quantity}
                    — ${money(item.product.price * item.quantity)}</p>
                `).join("")}

                <hr style="margin:15px 0;">
                <h2>Total: ${money(total)}</h2>

                <p>Payment method: Demo payment (no real money is charged).</p>

                <button id="place-order" class="btn">
                    Place Order
                </button>

                <p id="checkout-message" class="message"></p>
            </div>
        `;

        document.getElementById("place-order").addEventListener("click", placeOrder);

    } catch (error) {
        checkoutContent.textContent = error.message;
    }
}

async function placeOrder() {
    const button = document.getElementById("place-order");
    const message = document.getElementById("checkout-message");

    button.disabled = true;
    button.textContent = "Processing...";

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                items: getCart()
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        saveCart([]);

        checkoutContent.innerHTML = `
            <div class="empty-state">
                <h2>🎉 Order Placed Successfully!</h2>
                <p>Your order number is #${data.orderId}</p>
                <h3>Total: ${money(data.total)}</h3>
                <a href="orders.html" class="btn">View My Orders</a>
            </div>
        `;

    } catch (error) {
        message.textContent = error.message;
        button.disabled = false;
        button.textContent = "Place Order";
    }
}

async function loadOrders() {
    if (!ordersList) return;

    try {
        const user = await getCurrentUser();

        if (!user) {
            ordersList.innerHTML = `
                <div class="empty-state">
                    <h2>Login to view your orders.</h2>
                    <a href="login.html" class="btn">Login</a>
                </div>
            `;
            return;
        }

        const response = await fetch("/api/orders");

        if (!response.ok) {
            throw new Error("Could not load orders.");
        }

        const orders = await response.json();

        if (orders.length === 0) {
            ordersList.innerHTML = `
                <div class="empty-state">
                    <h2>No orders yet.</h2>
                    <a href="products.html" class="btn">Start Shopping</a>
                </div>
            `;
            return;
        }

        ordersList.innerHTML = orders.map(order => `
            <div class="order-card">
                <h3>Order #${order.id}</h3>
                <p>Date: ${escapeHTML(order.created_at)}</p>
                <p>Status: <span class="status">${escapeHTML(order.status)}</span></p>

                <h3>Total: ${money(order.total)}</h3>

                ${order.items.map(item => `
                    <div class="order-item">
                        ${escapeHTML(item.name)}
                        × ${item.quantity}
                        — ${money(item.price * item.quantity)}
                    </div>
                `).join("")}
            </div>
        `).join("");

    } catch (error) {
        ordersList.textContent = error.message;
    }
}

if (cartContent) loadCart();
if (checkoutContent) loadCheckout();
if (ordersList) loadOrders();