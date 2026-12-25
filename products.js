const productList = document.getElementById("product-list");
const detailsContainer = document.getElementById("product-details");

let allProducts = [];

async function loadProducts() {
    if (!productList) return;

    try {
        const response = await fetch("/api/products");

        if (!response.ok) throw new Error("Could not load products");

        allProducts = await response.json();

        displayProducts(
            document.body.dataset.page === "home"
                ? allProducts.slice(0, 4)
                : allProducts
        );

    } catch (error) {
        productList.innerHTML = "<p>Unable to load products. Please refresh.</p>";
    }
}

function displayProducts(products) {
    if (!productList) return;

    if (products.length === 0) {
        productList.innerHTML = "<p>No products found.</p>";
        return;
    }

    productList.innerHTML = products.map(product => `
        <article class="product-card">
            <a href="product-details.html?id=${product.id}">
                <img src="${escapeHTML(product.image || "")}"
                     alt="${escapeHTML(product.name)}"
                     onerror="this.src='https://placehold.co/500x400?text=Product'">
            </a>

            <div class="product-info">
                <p class="category">${escapeHTML(product.category)}</p>
                <h3>${escapeHTML(product.name)}</h3>
                <p class="price">${money(product.price)}</p>

                <button class="btn add-product"
                    data-id="${product.id}">
                    Add to Cart
                </button>
            </div>
        </article>
    `).join("");

    productList.querySelectorAll(".add-product").forEach(button => {
        button.addEventListener("click", () => {
            addToCart(Number(button.dataset.id));
        });
    });
}

function addToCart(id) {
    const product = allProducts.find(item => item.id === id);

    if (!product) return;

    const cart = getCart();
    const existing = cart.find(item => item.productId === id);

    if (existing) {
        if (existing.quantity >= 20) {
            alert("Maximum quantity is 20.");
            return;
        }

        existing.quantity++;
    } else {
        cart.push({
            productId: id,
            quantity: 1
        });
    }

    saveCart(cart);
    alert("Product added to cart!");
}

async function loadProductDetails() {
    if (!detailsContainer) return;

    const id = new URLSearchParams(location.search).get("id");

    if (!id || !/^[1-9]\d*$/.test(id)) {
        detailsContainer.innerHTML = "<p>Invalid product.</p>";
        return;
    }

    try {
        const response = await fetch(`/api/products/${id}`);

        if (!response.ok) throw new Error("Product not found");

        const product = await response.json();

        detailsContainer.innerHTML = `
            <div class="details-layout">
                <img src="${escapeHTML(product.image || "")}"
                     alt="${escapeHTML(product.name)}"
                     onerror="this.src='https://placehold.co/500x400?text=Product'">

                <div>
                    <p class="category">${escapeHTML(product.category)}</p>
                    <h1>${escapeHTML(product.name)}</h1>
                    <p class="price">${money(product.price)}</p>
                    <p>${escapeHTML(product.description)}</p>

                    <label>Quantity:</label>
                    <input class="quantity-input" id="detail-quantity"
                        type="number" min="1" max="20" value="1">

                    <button class="btn" id="detail-add">
                        Add to Cart
                    </button>
                </div>
            </div>
        `;

        document.getElementById("detail-add").addEventListener("click", () => {
            const quantity = Number(
                document.getElementById("detail-quantity").value
            );

            if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
                alert("Enter a quantity between 1 and 20.");
                return;
            }

            const cart = getCart();
            const existing = cart.find(item => item.productId === product.id);

            if (existing && existing.quantity + quantity > 20) {
                alert("Maximum quantity is 20.");
                return;
            }

            if (existing) {
                existing.quantity += quantity;
            } else {
                cart.push({
                    productId: product.id,
                    quantity
                });
            }

            saveCart(cart);
            alert("Product added to cart!");
        });

    } catch (error) {
        detailsContainer.innerHTML = "<p>Product not found.</p>";
    }
}

// Search and category filters
const searchInput = document.getElementById("search");
const categoryInput = document.getElementById("category");

function filterProducts() {
    const search = searchInput?.value.toLowerCase() || "";
    const category = categoryInput?.value || "all";

    const filtered = allProducts.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(search);
        const matchesCategory = category === "all" || product.category === category;

        return matchesSearch && matchesCategory;
    });

    displayProducts(filtered);
}

searchInput?.addEventListener("input", filterProducts);
categoryInput?.addEventListener("change", filterProducts);

if (productList) loadProducts();
if (detailsContainer) loadProductDetails();