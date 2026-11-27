/**
 * Middleware to require authentication for protected routes.
 * Redirects to login page if user is not authenticated.
 * Sets res.locals.isLoggedIn = true for authenticated requests.
 */
const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) {
        res.locals.isLoggedIn = true;
        return next();
    }

    if (typeof req.flash === 'function') {
        req.flash('error', 'Please log in to view that page.');
    }
    return res.redirect('/login');
};

/**
 * Middleware factory to require one or more roles for route access.
 *
 * @param {...string} allowedRoles - Role names allowed (e.g., 'admin', 'staff', 'user')
 * @returns {Function} Express middleware function
 */
const requireRole = (...allowedRoles) => {
    const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());

    return (req, res, next) => {
        if (!req.session || !req.session.user) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'You must be logged in to access this page.');
            }
            return res.redirect('/login');
        }

        const currentRole = String(
            req.session.user.roleName || req.session.user.role || ''
        ).toLowerCase();

        if (!normalizedAllowed.includes(currentRole)) {
            if (typeof req.flash === 'function') {
                req.flash('error', 'You do not have permission to view that page.');
            }
            return res.status(403).redirect('/users');
        }

        res.locals.isLoggedIn = true;
        return next();
    };
};

export { requireLogin, requireRole };