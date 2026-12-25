const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

async function submitAuth(url, form) {
    const message = document.getElementById("auth-message");
    const button = form.querySelector("button");

    message.textContent = "";
    button.disabled = true;
    button.textContent = "Please wait...";

    const formData = Object.fromEntries(new FormData(form));

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        message.style.color = "green";
        message.textContent = data.message;

        setTimeout(() => {
            location.href = "index.html";
        }, 700);

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message || "Something went wrong.";
    } finally {
        button.disabled = false;
        button.textContent = url.includes("register")
            ? "Create Account"
            : "Login";
    }
}

loginForm?.addEventListener("submit", event => {
    event.preventDefault();
    submitAuth("/api/auth/login", loginForm);
});

registerForm?.addEventListener("submit", event => {
    event.preventDefault();
    submitAuth("/api/auth/register", registerForm);
});