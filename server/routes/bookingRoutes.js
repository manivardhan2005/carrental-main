import express from "express";
import {
    changeBookingStatus,
    checkAvailabilityOfCar,
    createBooking,
    getOwnerBookings,
    getUserBookings,
    cancelBooking,
    createStripeSession,
    verifyPayment
} from "../controllers/bookingController.js";
import { protect } from "../middleware/auth.js";

const bookingRouter = express.Router();

bookingRouter.post('/check-availability', checkAvailabilityOfCar);
bookingRouter.post('/create', protect, createBooking);
bookingRouter.post('/cancel', protect, cancelBooking);
bookingRouter.post('/stripe-checkout', protect, createStripeSession);
bookingRouter.post('/verify-payment', protect, verifyPayment);
bookingRouter.get('/user', protect, getUserBookings);
bookingRouter.get('/owner', protect, getOwnerBookings);
bookingRouter.post('/change-status', protect, changeBookingStatus);

export default bookingRouter;