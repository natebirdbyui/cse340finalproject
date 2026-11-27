import bcrypt from 'bcryptjs';
import db from '../models/db.js';

const LOGIN_VIEW = 'forms/login/login';

export const renderLoginPage = (req, res) => {
    if (req.session?.user) {
        return res.redirect('/users');
    }

    return res.render(LOGIN_VIEW, {
        title: 'Login',
        formData: {},
        errorMessage: null
    });
};

export const loginUser = async (req, res, next) => {
    try {
        const email = (req.body.email || '').trim().toLowerCase();
        const password = req.body.password || '';

        if (!email || !password) {
            return res.status(400).render(LOGIN_VIEW, {
                title: 'Login',
                formData: { email },
                errorMessage: 'Please enter both your email address and password.'
            });
        }

        const { rows } = await db.query(
            `SELECT user_id, name, email, password_hash, role
             FROM cse340finalproject.users
             WHERE LOWER(email) = $1
             LIMIT 1`,
            [email]
        );

        const user = rows[0];
        const passwordMatches = user
            ? await bcrypt.compare(password, user.password_hash)
            : false;

        if (!user || !passwordMatches) {
            return res.status(401).render(LOGIN_VIEW, {
                title: 'Login',
                formData: { email },
                errorMessage: 'Invalid email or password.'
            });
        }

        const existingCart = req.session.cart;
        const existingGuests = req.session.guestCount;

        req.session.regenerate((err) => {
            if (err) return next(err);

            if (Array.isArray(existingCart)) req.session.cart = existingCart;
            if (existingGuests) req.session.guestCount = existingGuests;

            req.session.user = {
                user_id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role || 'user'
            };

            return res.redirect('/users');
        });
    } catch (err) {
        next(err);
    }
};

export const logoutUser = (req, res, next) => {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie('connect.sid');
        return res.redirect('/login');
    });
};