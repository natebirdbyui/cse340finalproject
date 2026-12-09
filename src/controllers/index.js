import { getAllMenuItems, getMenuItemsByCategory } from '../models/menuModel.js';
import { getBookingsByUserId } from '../models/bookingModel.js';
import db from '../models/db.js'; 
/**
 * Controller for rendering the home page
 */
export const homePage = (req, res) => {
    res.render('home', {
        title: 'Home'
    });
};

export const menuPage = async (req, res, next) => {
    try {
        const menuItems = await getAllMenuItems();
        const menuByCategory = await getMenuItemsByCategory();

        res.render('menu', {
            title: 'Menu',
            menuItems,
            menuByCategory
        });
    } catch (err) {
        next(err);
    }
};

export const bookingPage = (req, res) => {
    res.render('booking', {
        title: 'Booking'
    });
};

export const contactPage = (req, res) => {
    res.render('forms/contact_us/contact_us', {
        title: 'Contact Us'
    });
};

export const aboutPage = (req, res) => {
    res.render('about_us', {
        title: 'About Us'
    });
};

export const cartPage = (req, res) => {
    res.render('cart', {
        title: 'Cart'
    });
};

export const loginPage = (req, res) => {
    res.render('forms/login/login', {
        title: 'Login'
    });
};  

export const myAccountPage = async (req, res, next) => {
    try {
        const userId =
            req.session?.user?.user_id ||
            res.locals?.currentUser?.user_id ||
            req.session?.userId ||
            null;

        const bookings = userId ? await getBookingsByUserId(userId) : [];

        return res.render('my_account', {
            title: 'My Account',
            bookings
        });
    } catch (err) {
        next(err);
    }
};

export const contactResponsesPage = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT message_id, full_name, phone, email, subject, message, status, created_at
             FROM cse340finalproject.contact_messages
             ORDER BY created_at DESC, message_id DESC`
        );

        return res.render('forms/contact_us/responses', {
            title: 'Contact Responses',
            messages: result.rows
        });
    } catch (err) {
        next(err);
    }
};

export const submitContactMessage = async (req, res, next) => {
    try {
        const fullName = (req.body.name || '').trim();
        const phone = (req.body.phone || '').trim() || null;
        const email = (req.body.email || '').trim().toLowerCase();
        const subject = (req.body.subject || '').trim();
        const message = (req.body.message || '').trim();

        if (!fullName || !email || !subject || !message) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'Please fill out all required contact fields.');
            }
            return res.redirect('/contact_us');
        }

        await db.query(
            `INSERT INTO cse340finalproject.contact_messages
                (full_name, phone, email, subject, message)
             VALUES ($1, $2, $3, $4, $5)`,
            [fullName, phone, email, subject, message]
        );

        if (typeof req.flash === 'function') {
            req.flash('success', 'Thank you! Your message has been sent.');
        }
        return res.redirect('/contact_us');
    } catch (err) {
        next(err);
    }
};

export const updateContactStatus = async (req, res, next) => {
    try {
        const messageId = Number.parseInt(req.params.id, 10);
        const status = String(req.body.status || '').trim().toLowerCase();
        const allowedStatuses = ['new', 'read', 'archived'];

        if (!Number.isInteger(messageId) || !allowedStatuses.includes(status)) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'Invalid message status.');
            }
            return res.redirect('/contact/responses');
        }

        await db.query(
            `UPDATE cse340finalproject.contact_messages
             SET status = $1
             WHERE message_id = $2`,
            [status, messageId]
        );

        if (typeof req.flash === 'function') {
            req.flash('success', 'Message status updated.');
        }
        return res.redirect('/contact/responses');
    } catch (err) {
        next(err);
    }
};