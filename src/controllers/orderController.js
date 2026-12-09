import { getMenuItemById } from '../models/menuModel.js';
import { 
    createBooking,
    getBookedEventDates,
    isDateBooked,
    getAllBookings,
    updateBookingStatusById,
    cancelBookingForUser
} from '../models/bookingModel.js';

const TAX_RATE = 0.06;

function ensureCart(req) {
    if (!req.session) return [];
    if (!Array.isArray(req.session.cart)) {
        req.session.cart = [];
    }
    return req.session.cart;
}

function getSessionGuests(req) {
    const guests = Number.parseInt(req.session?.guestCount, 10);
    return Number.isInteger(guests) && guests > 0 ? guests : 0;
}

function summarizeCart(cart, guestCount = 0) {
    const subtotal = cart.reduce(
        (sum, item) => sum + Number(item.tray_price) * Number(item.trays),
        0
    );
    const tax = Number((subtotal * TAX_RATE).toFixed(2));
    const total = Number((subtotal + tax).toFixed(2));
    const totalTrays = cart.reduce((sum, item) => sum + Number(item.trays), 0);

    return {
        items: cart,
        totalTrays,
        subtotal: Number(subtotal.toFixed(2)),
        tax,
        total,
        guestCount
    };
}

export const addToCart = async (req, res, next) => {
    try {
        const menuItemId = Number.parseInt(req.body.menu_item_id, 10);
        const traysToAdd = Math.max(1, Number.parseInt(req.body.trays || '1', 10));
        const incomingGuests = Number.parseInt(req.body.guest_count, 10);

        if (req.session && Number.isInteger(incomingGuests) && incomingGuests >= 1 && incomingGuests <= 2000) {
            req.session.guestCount = incomingGuests;
        }

        const menuItem = await getMenuItemById(menuItemId);
        if (!menuItem) {
            return res.status(404).json({ error: 'Menu item not found.' });
        }

        const cart = ensureCart(req);
        const existing = cart.find((item) => item.menu_item_id === menuItem.menu_item_id);

        if (existing) {
            existing.trays += traysToAdd;
        } else {
            cart.push({
                menu_item_id: menuItem.menu_item_id,
                name: menuItem.name,
                category: menuItem.category,
                image: menuItem.image,
                servings_per_tray: Number(menuItem.servings_per_tray),
                price_per_serving: Number(menuItem.price_per_serving),
                tray_price: Number(menuItem.tray_price),
                trays: traysToAdd
            });
        }

        const summary = summarizeCart(cart, getSessionGuests(req));
        if (req.headers.accept?.includes('application/json')) {
            return res.json({ ok: true, cart: summary });
        }
        return res.redirect('/menu');
    } catch (err) {
        next(err);
    }
};

export const updateCartItem = (req, res) => {
    const menuItemId = Number.parseInt(req.body.menu_item_id, 10);
    const trays = Number.parseInt(req.body.trays, 10);
    const cart = ensureCart(req);

    if (!Number.isInteger(trays) || trays <= 0) {
        req.session.cart = cart.filter((item) => item.menu_item_id !== menuItemId);
    } else {
        const target = cart.find((item) => item.menu_item_id === menuItemId);
        if (target) target.trays = trays;
    }

    const summary = summarizeCart(req.session.cart, getSessionGuests(req));
    if (req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true, cart: summary });
    }
    return res.redirect('/cart');
};

export const removeCartItem = (req, res) => {
    const menuItemId = Number.parseInt(req.body.menu_item_id, 10);
    const cart = ensureCart(req);
    req.session.cart = cart.filter((item) => item.menu_item_id !== menuItemId);

    const summary = summarizeCart(req.session.cart, getSessionGuests(req));
    if (req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true, cart: summary });
    }
    return res.redirect('/cart');
};

export const updateGuestCount = (req, res) => {
    const parsed = Number.parseInt(req.body.guest_count, 10);
    if (req.session) {
        req.session.guestCount = Number.isInteger(parsed) && parsed >= 1
            ? Math.min(parsed, 2000)
            : 0;
    }

    const summary = summarizeCart(ensureCart(req), getSessionGuests(req));
    if (req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true, guestCount: summary.guestCount, cart: summary });
    }
    return res.redirect('back');
};

export const getCartJson = (req, res) => {
    res.json({
        ok: true,
        cart: summarizeCart(ensureCart(req), getSessionGuests(req))
    });
};

export const renderCartPage = (req, res) => {
    const guests = getSessionGuests(req);
    res.render('cart', {
        title: 'Your Cart',
        cart: summarizeCart(ensureCart(req), guests),
        guests
    });
};

export const renderBookingPage = (req, res) => {
    const guests = getSessionGuests(req);
    res.render('booking', {
        title: 'Booking & Checkout',
        cart: summarizeCart(ensureCart(req), guests),
        guests,
        formData: {},
        errorMessage: null,
        confirmation: null
    });
};

export const submitBooking = async (req, res, next) => {
    try {
        const sessionGuests = getSessionGuests(req);
        const cartSummary = summarizeCart(ensureCart(req), sessionGuests);

        const firstName = (req.body.fname || '').trim();
        const lastName = (req.body.lname || '').trim();
        const customerName = (
            req.body.customer_name || `${firstName} ${lastName}`
        ).trim();

        const customerEmail = (req.body.customer_email || req.body.email || '').trim();
        const customerPhone = (req.body.customer_phone || req.body.phone || '').trim() || null;
        const eventDate = (req.body.event_date || req.body['event-date'] || '').trim();

        const rawGuestCount = Number.parseInt(req.body.guest_count, 10);
        const guestCount = Number.isInteger(rawGuestCount) && rawGuestCount > 0
            ? rawGuestCount
            : sessionGuests;

        const extraDetails = [
            req.body['event-name'] ? `Event: ${req.body['event-name'].trim()}` : '',
            req.body['event-time'] ? `Time: ${req.body['event-time'].trim()}` : '',
            req.body['event-type'] ? `Type: ${req.body['event-type'].trim()}` : '',
            req.body.street
                ? `Address: ${req.body.street.trim()}, ${(req.body.city || '').trim()}, ${(req.body.state || '').trim()} ${(req.body.zip || '').trim()}`
                : '',
            (req.body.notes || '').trim()
        ].filter(Boolean);

        const notes = extraDetails.length ? extraDetails.join(' | ') : null;

        if (!cartSummary.items.length) {
            return res.status(400).render('booking', {
                title: 'Booking & Checkout',
                cart: cartSummary,
                guests: guestCount,
                formData: req.body,
                errorMessage: 'Please add at least one menu tray before completing your order.',
                confirmation: null
            });
        }

        if (!customerName || !customerEmail || !eventDate || !Number.isInteger(guestCount) || guestCount < 1) {
            return res.status(400).render('booking', {
                title: 'Booking & Checkout',
                cart: cartSummary,
                guests: guestCount,
                formData: req.body,
                errorMessage: 'Please fill out your name, email, event date, and a valid guest count.',
                confirmation: null
            });
        }

        const alreadyBooked = await isDateBooked(eventDate);
        if (alreadyBooked) {
            return res.status(409).render('booking', {
                title: 'Booking & Checkout',
                cart: cartSummary,
                guests: guestCount,
                formData: req.body,
                errorMessage: `Sorry, ${eventDate} is already booked. Please choose another available date on the calendar.`,
                confirmation: null
            });
        }

        const userId = req.session?.user?.user_id || req.session?.userId || null;

        const confirmation = await createBooking({
            userId,
            customerName,
            customerEmail,
            customerPhone,
            eventDate,
            guestCount,
            notes,
            cartItems: cartSummary.items,
            taxRate: TAX_RATE
        });

        req.session.cart = [];
        req.session.guestCount = 0;
        req.session.lastBooking = confirmation;

        return res.render('booking', {
            title: 'Order Confirmed',
            cart: summarizeCart([], 0),
            guests: 0,
            formData: {},
            errorMessage: null,
            confirmation
        });
    } catch (err) {
        next(err);
    }
};

export const getBookedDatesJson = async (req, res, next) => {
    try {
        const booked = await getBookedEventDates();
        const events = booked.map((row) => ({
            title: "Booked Date",
            start: row.event_date,
            color: "#b91c1c",
            allDay: true
        }));

        return res.json({ ok: true, events });
    } catch (err) {
        next(err);
    }
};

export const getAllBookingsPage = async (req, res, next) => {
    try {
        const bookings = await getAllBookings();
        return res.render('all_bookings', {
            title: 'All Bookings',
            bookings
        });
    } catch (err) {
        next(err);
    }
};

export const updateBookingStatus = async (req, res, next) => {
    try {
        const bookingId = Number.parseInt(req.params.id, 10);
        const status = String(req.body.status || '').trim().toLowerCase();
        const allowedStatuses = ['confirmed', 'completed', 'cancelled'];

        if (!Number.isInteger(bookingId) || !allowedStatuses.includes(status)) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'Invalid booking status.');
            }
            return res.redirect('/bookings/list');
        }

        await updateBookingStatusById(bookingId, status);

        if (typeof req.flash === 'function') {
            req.flash('success', `Booking #${bookingId} marked as ${status}.`);
        }
        return res.redirect('/bookings/list');
    } catch (err) {
        next(err);
    }
};

export const cancelMyBooking = async (req, res, next) => {
    try {
        const bookingId = Number.parseInt(req.params.id, 10);
        const userId =
            req.session?.user?.user_id ||
            res.locals?.currentUser?.user_id ||
            req.session?.userId ||
            null;

        if (!userId || !Number.isInteger(bookingId)) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'Invalid booking cancellation request.');
            }
            return res.redirect('/my_account');
        }

        const cancelled = await cancelBookingForUser(bookingId, userId);

        if (typeof req.flash === 'function') {
            if (cancelled) {
                req.flash('success', {
                    title: 'Booking Cancelled',
                    text: `Booking #${bookingId} has been cancelled and the date is now open.`
                });
            } else {
                req.flash('warning', 'This booking could not be cancelled (it may already be cancelled or completed).');
            }
        }

        return res.redirect('/my_account');
    } catch (err) {
        next(err);
    }
};