import bcrypt from 'bcryptjs';
import db from '../models/db.js';

const LOGIN_VIEW = 'forms/login/login';
const REGISTER_VIEW = 'forms/register/register';
const PASSWORD_REGEX = /^(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/;

export const renderLoginPage = (req, res) => {
    if (req.session?.user) {
        return res.redirect('/');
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
            `SELECT user_id, full_name, email, password_hash, role
             FROM cse340finalproject."user"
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
        const userRole = user.role || 'user';

        req.session.regenerate((err) => {
            if (err) return next(err);

            if (Array.isArray(existingCart)) req.session.cart = existingCart;
            if (existingGuests) req.session.guestCount = existingGuests;

            req.session.user = {
                user_id: user.user_id,
                name: user.full_name,
                full_name: user.full_name,
                email: user.email,
                role: userRole,
                roleName: userRole
            };

            if (typeof req.flash === 'function') {
                req.flash('success', `Welcome back, ${user.full_name}!`);
            }

            return res.redirect('/');
        });
    } catch (err) {
        next(err);
    }
    
};

export const renderRegisterPage = (req, res) => {
    if (req.session?.user) {
        return res.redirect('/');
    }

    return res.render(REGISTER_VIEW, {
        title: 'Register',
        formData: {},
        errorMessage: null
    });
};

export const registerUser = async (req, res, next) => {
    try {
        const name = (req.body.name || '').trim();
        const email = (req.body.email || '').trim().toLowerCase();
        const emailConfirm = (req.body.emailConfirm || '').trim().toLowerCase();
        const password = req.body.password || '';
        const passwordConfirm = req.body.passwordConfirm || '';

        const stickyData = { name, email, emailConfirm };

        if (!name || name.length < 2) {
            return res.status(400).render(REGISTER_VIEW, {
                title: 'Register',
                formData: stickyData,
                errorMessage: 'Please enter your name (at least 2 characters).'
            });
        }

        if (!email || email !== emailConfirm) {
            return res.status(400).render(REGISTER_VIEW, {
                title: 'Register',
                formData: stickyData,
                errorMessage: 'Email addresses must match.'
            });
        }

        if (!PASSWORD_REGEX.test(password)) {
            return res.status(400).render(REGISTER_VIEW, {
                title: 'Register',
                formData: stickyData,
                errorMessage: 'Password must be at least 8 characters and include a number and special character.'
            });
        }

        if (password !== passwordConfirm) {
            return res.status(400).render(REGISTER_VIEW, {
                title: 'Register',
                formData: stickyData,
                errorMessage: 'Passwords must match.'
            });
        }

        const existing = await db.query(
            `SELECT user_id
             FROM cse340finalproject."user"
             WHERE LOWER(email) = $1
             LIMIT 1`,
            [email]
        );

        if (existing.rows.length > 0) {
            return res.status(409).render(REGISTER_VIEW, {
                title: 'Register',
                formData: stickyData,
                errorMessage: 'An account with that email already exists. Try logging in instead.'
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const { rows } = await db.query(
            `INSERT INTO cse340finalproject."user"
                (full_name, email, password_hash, role)
             VALUES ($1, $2, $3, 'user')
             RETURNING user_id, full_name, email, role`,
            [name, email, passwordHash]
        );

        const createdUser = rows[0];
        const existingCart = req.session.cart;
        const existingGuests = req.session.guestCount;
        const userRole = createdUser.role || 'user';

        req.session.regenerate((err) => {
            if (err) return next(err);

            if (Array.isArray(existingCart)) req.session.cart = existingCart;
            if (existingGuests) req.session.guestCount = existingGuests;

            req.session.user = {
                user_id: createdUser.user_id,
                name: createdUser.full_name,
                full_name: createdUser.full_name,
                email: createdUser.email,
                role: userRole,
                roleName: userRole
            };

            if (typeof req.flash === 'function') {
                req.flash('success', `Account created! Welcome, ${createdUser.full_name}!`);
            }

            return res.redirect('/');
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

export const getAllUsers = async (req, res, next) => {
    try {
        const { rows: users } = await db.query(
            `SELECT user_id, full_name, email, role, created_at
             FROM cse340finalproject."user"
             ORDER BY user_id ASC`
        );

        return res.render('forms/register/list', {
            title: 'All Users',
            users
        });
    } catch (err) {
        next(err);
    }
};

export const updateUserById = async (req, res, next) => {
    try {
        const targetId = Number.parseInt(req.params.id, 10);
        const fullName = (req.body.full_name || '').trim();
        const email = (req.body.email || '').trim().toLowerCase();
        const role = String(req.body.role || 'user').trim().toLowerCase();

        const allowedRoles = ['admin', 'staff', 'user'];
        if (!Number.isInteger(targetId) || !fullName || !email || !allowedRoles.includes(role)) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'Invalid user details or role.');
            }
            return res.redirect('/register/list');
        }

        await db.query(
            `UPDATE cse340finalproject."user"
             SET full_name = $1, email = $2, role = $3
             WHERE user_id = $4`,
            [fullName, email, role, targetId]
        );

        if (typeof req.flash === 'function') {
            req.flash('success', 'User account updated.');
        }
        return res.redirect('/register/list');
    } catch (err) {
        next(err);
    }
};

export const deleteUserById = async (req, res, next) => {
    try {
        const targetId = Number.parseInt(req.params.id, 10);
        const currentUserId = Number.parseInt(req.session?.user?.user_id, 10);

        if (!Number.isInteger(targetId)) {
            return res.redirect('/register/list');
        }

        if (currentUserId && targetId === currentUserId) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'You cannot delete the account you are currently logged into.');
            }
            return res.redirect('/register/list');
        }

        await db.query(
            `DELETE FROM cse340finalproject."user"
             WHERE user_id = $1`,
            [targetId]
        );

        if (typeof req.flash === 'function') {
            req.flash('success', 'User account deleted.');
        }
        return res.redirect('/register/list');
    } catch (err) {
        next(err);
    }
};