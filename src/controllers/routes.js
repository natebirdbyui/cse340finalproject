import { Router } from 'express';
import {
    homePage,
    menuPage,
    contactPage,
    aboutPage,
    registerPage,
    userPage
} from './index.js';
import {
    renderLoginPage,
    loginUser,
    renderRegisterPage,
    registerUser,
    logoutUser,
    getAllUsers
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
    submitBooking
} from './orderController.js';
import { requireLogin, requireRole } from '../middleware/auth.js';

const router = Router();

// Page routes
router.get('/', homePage);
router.get('/menu', menuPage);
router.get('/contact_us', contactPage);
router.get('/about_us', aboutPage);
router.get('/login', renderLoginPage);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/register', renderRegisterPage);
router.post('/register', registerUser);

// Protected account & staff/admin directory routes
router.get('/users', requireLogin, userPage);
router.get('/register/list', requireRole('admin', 'staff'), getAllUsers);


router.get('/api/cart', getCartJson);
router.get('/api/bookings/dates', getBookedDatesJson);

// Cart & Booking routes (session + PostgreSQL backed)
router.post('/cart/add', addToCart);
router.post('/cart/update', updateCartItem);
router.post('/cart/remove', removeCartItem);
router.post('/cart/guests', updateGuestCount);
router.get('/cart', renderCartPage);

//booking page routes with login required
router.get('/booking', requireLogin, renderBookingPage);
router.post('/booking', requireLogin, submitBooking);

// Page-specific CSS partials
router.use('/', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/hero-banner.css">');
    next();
});

router.use('/about_us', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/about-us.css">');
    next();
});

router.use('/booking', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/booking.css"> <link rel="stylesheet" href="/css/partials/calendar.css">');
    next();
});

router.use('/menu', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/menu.css">');
    next();
});

router.use('/contact_us', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/contact-us.css">');
    next();
});

router.use('/cart', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/partials/cart-page.css">');
    next();
});

export default router;