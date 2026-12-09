import { Router } from 'express';
import {
    homePage,
    menuPage,
    contactPage,
    submitContactMessage,
    aboutPage,
    myAccountPage,
    contactResponsesPage,
    updateContactStatus
} from './index.js';
import {
    renderLoginPage,
    loginUser,
    renderRegisterPage,
    registerUser,
    logoutUser,
    getAllUsers,
    updateUserById,
    deleteUserById,
} from './authController.js';
import {
    addToCart,
    updateCartItem,
    removeCartItem,
    updateGuestCount,
    getCartJson,
    getBookedDatesJson,
    renderCartPage,
    renderBookingPage,
    submitBooking,
    getAllBookingsPage,
    updateBookingStatus,
    cancelMyBooking,
} from './orderController.js';
import { requireLogin, requireRole } from '../middleware/auth.js';

const router = Router();

// Page-specific CSS partials (must be registered BEFORE routes that call res.render)
router.use('/', (req, res, next) => {
    if (req.path === '/') {
        res.addStyle('<link rel="stylesheet" href="/css/partials/hero-banner.css">');
    }
    next();
});

router.use('/menu', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/menu.css">');
    next();
});

router.use('/about_us', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/about-us.css">');
    next();
});

router.use('/contact_us', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/contact-us.css">');
    next();
});

router.use(['/login', '/register'], (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/login.css">');
    next();
});

router.use('/cart', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/cart-page.css">');
    next();
});

router.use('/booking', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/booking.css">\n<link rel="stylesheet" href="/css/partials/calendar.css">');
    next();
});

// Public page & auth routes
router.get('/', homePage);
router.get('/menu', menuPage);
router.get('/contact_us', contactPage);
router.post('/contact', submitContactMessage);
router.post('/contact_us', submitContactMessage);
router.get('/about_us', aboutPage);
router.get('/login', renderLoginPage);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/register', renderRegisterPage);
router.post('/register', registerUser);

// Protected account & staff/admin directory routes
router.get('/my_account', requireLogin, myAccountPage);
router.get('/register/list', requireRole('admin', 'staff'), getAllUsers);
//Staff and Admin able to review Bookings
router.get('/bookings/list', requireRole('admin', 'staff'), getAllBookingsPage);
router.post('/bookings/:id/status', requireRole('admin', 'staff'), updateBookingStatus);

// Admin-only account management routes
router.post('/users/:id/role', requireRole('admin'), updateUserById);
router.post('/users/:id/delete', requireRole('admin'), deleteUserById);

// Cart & calendar API routes (guests can browse menu and build a cart)
router.get('/api/cart', getCartJson);
router.get('/api/bookings/dates', getBookedDatesJson);
router.post('/cart/add', addToCart);
router.post('/cart/update', updateCartItem);
router.post('/cart/remove', removeCartItem);
router.post('/cart/guests', updateGuestCount);
router.get('/cart', renderCartPage);

// Booking routes (require login or registration to book)
router.get('/booking', requireLogin, renderBookingPage);
router.post('/booking', requireLogin, submitBooking);
router.post('/booking/:id/cancel', requireLogin, cancelMyBooking);
router.get('/contact/responses', requireRole('admin', 'staff'), contactResponsesPage);
router.post('/contact/responses/:id/status', requireRole('admin', 'staff'), updateContactStatus);
export default router;