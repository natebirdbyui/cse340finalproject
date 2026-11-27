// calendar.js
console.log("calendar.js loaded");

const holidayCache = new Map();

async function fetchUsHolidaysForYear(year) {
    if (holidayCache.has(year)) {
        return holidayCache.get(year);
    }

    try {
        const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/US`);
        if (!res.ok) return [];

        const data = await res.json();
        const events = Array.isArray(data)
            ? data.map((h) => ({
                title: h.localName || h.name,
                start: h.date,
                color: "#d97706",
                allDay: true
            }))
            : [];

        holidayCache.set(year, events);
        return events;
    } catch (err) {
        console.error(`Failed to fetch US holidays for ${year}:`, err);
        return [];
    }
}

async function fetchBookedEvents() {
    try {
        const res = await fetch("/api/bookings/dates", {
            headers: { Accept: "application/json" }
        });
        if (!res.ok) return [];

        const data = await res.json();
        return Array.isArray(data.events)
            ? data.events.map((ev) => ({
                ...ev,
                allDay: true
            }))
            : [];
    } catch (err) {
        console.error("Failed to load booked dates:", err);
        return [];
    }
}

export async function initCalendar() {
    const el = document.querySelector("#calendar");
    if (!el) return;

    if (!window.FullCalendar) {
        console.error("FullCalendar global script not loaded.");
        return;
    }

    const bookedEvents = await fetchBookedEvents();

    const calendar = new window.FullCalendar.Calendar(el, {
        initialView: "dayGridMonth",
        height: "auto",
        events: async (fetchInfo, successCallback, failureCallback) => {
            try {
                // Determine all years spanned by the current calendar view
                const startYear = fetchInfo.start.getUTCFullYear();
                const endYear = fetchInfo.end.getUTCFullYear();
                const years = [];
                for (let y = startYear; y <= endYear; y++) {
                    years.push(y);
                }

                const holidayArrays = await Promise.all(
                    years.map((year) => fetchUsHolidaysForYear(year))
                );
                const holidays = holidayArrays.flat();

                successCallback([...holidays, ...bookedEvents]);
            } catch (err) {
                console.error("Calendar event load error:", err);
                failureCallback(err);
            }
        }
    });

    calendar.render();
}