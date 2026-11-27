// mobileCart.js
console.log("mobileCart.js loaded");

async function postMobileCartUpdate(menuItemId, trays) {
    const res = await fetch("/cart/update", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
        },
        body: JSON.stringify({
            menu_item_id: Number(menuItemId),
            trays: Number(trays)
        })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to update cart quantity");
    }

    window.dispatchEvent(
        new CustomEvent("cart:update", {
            detail: {
                cart: data.cart,
                totals: {
                    subtotal: data.cart.subtotal ?? 0,
                    tax: data.cart.tax ?? 0,
                    total: data.cart.total ?? 0
                }
            }
        })
    );
}

export function initMobileCart() {
    const drawer = document.querySelector(".mobile-cart-drawer");
    const openBtn = document.getElementById("open-cart");
    const closeBtn = document.getElementById("close-cart");
    const checkoutBtn = document.getElementById("mobile-checkout");

    if (checkoutBtn && checkoutBtn.tagName !== "A") {
        checkoutBtn.addEventListener("click", () => {
            window.location.href = "/cart";
        });
    }

    if (!drawer || !openBtn || !closeBtn) return;

    openBtn.addEventListener("click", () => {
        drawer.classList.add("open");
    });

    closeBtn.addEventListener("click", () => {
        drawer.classList.remove("open");
    });

    window.addEventListener("cart:update", (e) => {
        renderMobileCart(e.detail?.cart);
    });
}

function renderMobileCart(cartData) {
    const container = document.getElementById("mobile-cart-items");
    const subtotalEl = document.getElementById("mobile-subtotal");
    const taxEl = document.getElementById("mobile-tax");
    const totalEl = document.getElementById("mobile-total");
    const countEl = document.getElementById("mobile-count");

    if (!container || !cartData) return;

    const items = Array.isArray(cartData.items) ? cartData.items : [];
    const subtotal = Number(cartData.subtotal ?? 0);
    const tax = Number(cartData.tax ?? 0);
    const total = Number(cartData.total ?? 0);
    const totalTrays = Number(cartData.totalTrays ?? 0);

    if (items.length === 0) {
        container.innerHTML = "<p>Your order is empty.</p>";
        if (subtotalEl) subtotalEl.textContent = "0.00";
        if (taxEl) taxEl.textContent = "0.00";
        if (totalEl) totalEl.textContent = "0.00";
        if (countEl) countEl.textContent = "0";
        return;
    }

    container.innerHTML = items.map(item => {
        const trays = Number(item.trays ?? 1);
        const trayPrice =
            Number(item.tray_price) ||
            Number(item.servings_per_tray) * Number(item.price_per_serving);
        const lineTotal = (trays * trayPrice).toFixed(2);

        return `
            <div class="mobile-cart-item">
                <span>${item.name}</span>

                <div class="mobile-qty-controls">
                    <button type="button" class="minus" data-id="${item.menu_item_id}" data-trays="${trays - 1}">−</button>
                    <input
                        class="mobile-cart-quantity"
                        type="number"
                        min="0"
                        step="1"
                        value="${trays}"
                        data-id="${item.menu_item_id}">
                    <button type="button" class="plus" data-id="${item.menu_item_id}" data-trays="${trays + 1}">+</button>
                </div>

                <span>$${lineTotal}</span>
            </div>
        `;
    }).join("");

    container.querySelectorAll(".plus").forEach(btn => {
        btn.addEventListener("click", async () => {
            btn.disabled = true;
            await postMobileCartUpdate(btn.dataset.id, Number(btn.dataset.trays));
        });
    });

    container.querySelectorAll(".minus").forEach(btn => {
        btn.addEventListener("click", async () => {
            btn.disabled = true;
            await postMobileCartUpdate(btn.dataset.id, Number(btn.dataset.trays));
        });
    });

    container.querySelectorAll(".mobile-cart-quantity").forEach(input => {
        input.addEventListener("change", async () => {
            const parsed = Number.parseInt(input.value, 10);
            const nextTrays = Number.isInteger(parsed) && parsed >= 0 ? parsed : 1;
            await postMobileCartUpdate(input.dataset.id, nextTrays);
        });
    });

    if (subtotalEl) subtotalEl.textContent = subtotal.toFixed(2);
    if (taxEl) taxEl.textContent = tax.toFixed(2);
    if (totalEl) totalEl.textContent = total.toFixed(2);
    if (countEl) countEl.textContent = String(totalTrays);
}