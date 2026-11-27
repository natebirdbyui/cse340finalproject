// main.js
import { initSidebarMenu } from "./navigation.js";

console.log("main.js loaded:", location.pathname);

document.addEventListener("DOMContentLoaded", async () => {
    // Site-wide (every page)
    initSidebarMenu();

    // Home Page
    if (document.querySelector(".hero-banner")) {
        const { loadSlideshow } = await import("./slideshow.js");
        const { loadMealOfTheDay } = await import("./mealOfTheDay.js");

        loadSlideshow();
        loadMealOfTheDay();
    }

    // About Us Page
    if (document.querySelector(".owner-reel")) {
        const { loadAboutUsSlideshow } = await import("./aboutUs.js");
        loadAboutUsSlideshow();
    }

    // Menu Page (backend session cart via cartUI.js)
    if (document.querySelector(".menu-page")) {
        const { initGuestCalculator } = await import("./guestCalculator.js");
        const { initCartSidebar, initAddToCart } = await import("./cartUI.js");
        const { initMobileCart } = await import("./mobileCart.js");

        initGuestCalculator();
        initCartSidebar();
        initAddToCart();
        initMobileCart();
    }

    // Booking Page (server-rendered cart + POST /booking)
    if (document.querySelector("#checkout-form")) {
        const { initBookingValidation } = await import("./bookingValidation.js");
        const { initCalendar } = await import("./calendar.js");

        initBookingValidation();
        initCalendar();

        // Sync guest count input on booking page with display + fallback from localStorage if session had 0
        const guestInput = document.getElementById("guest_count");
        const guestDisplay = document.getElementById("booking-guests");
        if (guestInput && guestDisplay) {
            const savedGuests = Number.parseInt(localStorage.getItem("hipoc_guest_count") || "", 10);
            if (!guestInput.value && Number.isInteger(savedGuests) && savedGuests > 0) {
                guestInput.value = String(savedGuests);
                guestDisplay.textContent = String(savedGuests);
            }
            guestInput.addEventListener("input", () => {
                guestDisplay.textContent = guestInput.value || "0";
            });
        }
    }
});