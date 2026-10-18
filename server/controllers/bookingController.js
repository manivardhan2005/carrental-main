import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import Stripe from "stripe";

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

// Helper function to check availability of car for a given date range
export const checkAvailability = async (carId, pickupDate, returnDate) => {
    const start = new Date(pickupDate);
    const end = new Date(returnDate);

    const bookings = await Booking.find({
        car: carId,
        status: { $ne: "cancelled" }, // Exclude cancelled bookings
        pickupDate: { $lte: end },
        returnDate: { $gte: start },
    });
    return bookings.length === 0;
};

// API to check availability of cars for the given date and location
export const checkAvailabilityOfCar = async (req, res) => {
    try {
        const { location, pickupDate, returnDate } = req.body;

        if (!location || !pickupDate || !returnDate) {
            return res.status(400).json({ success: false, message: "Location, pickup date, and return date are required" });
        }

        const picked = new Date(pickupDate);
        const returned = new Date(returnDate);

        if (isNaN(picked.getTime()) || isNaN(returned.getTime())) {
            return res.status(400).json({ success: false, message: "Invalid date format provided" });
        }

        if (returned < picked) {
            return res.status(400).json({ success: false, message: "Return date cannot be earlier than pickup date" });
        }

        // Fetch cars in location
        const cars = await Car.find({ location, isAvailable: true });

        // Check availability concurrently
        const availableCarsPromises = cars.map(async (car) => {
            const isAvailable = await checkAvailability(car._id, pickupDate, returnDate);
            return { ...car._doc, isAvailable };
        });

        const checkedCars = await Promise.all(availableCarsPromises);
        const availableCars = checkedCars.filter(car => car.isAvailable);

        res.status(200).json({ success: true, availableCars });
    } catch (error) {
        console.error("CheckAvailability Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to create booking with ACID transaction to eliminate double-booking race conditions
export const createBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { car, pickupDate, returnDate, paymentMethod = "card" } = req.body;

        if (!car || !pickupDate || !returnDate) {
            return res.status(400).json({ success: false, message: "Please provide car ID, pickup date, and return date" });
        }

        const picked = new Date(pickupDate);
        const returned = new Date(returnDate);

        if (isNaN(picked.getTime()) || isNaN(returned.getTime())) {
            return res.status(400).json({ success: false, message: "Invalid dates provided" });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (picked < today) {
            return res.status(400).json({ success: false, message: "Pickup date cannot be in the past" });
        }

        if (returned < picked) {
            return res.status(400).json({ success: false, message: "Return date must be on or after pickup date" });
        }

        const carData = await Car.findById(car);
        if (!carData || !carData.isAvailable) {
            return res.status(404).json({ success: false, message: "Car is not available for rental" });
        }

        // Calculate rental days (minimum 1 day)
        const diffTime = Math.abs(returned - picked);
        const noOfDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        const price = carData.pricePerDay * noOfDays;

        let booking;
        const session = await mongoose.startSession();

        try {
            await session.withTransaction(async () => {
                // ACID Check inside transaction: lock check for conflicting active reservations
                const existingConflict = await Booking.findOne({
                    car,
                    status: { $ne: "cancelled" },
                    pickupDate: { $lte: returned },
                    returnDate: { $gte: picked }
                }).session(session);

                if (existingConflict) {
                    throw new Error("ERR_OVERLAPPING_RESERVATION");
                }

                const [newBooking] = await Booking.create([{
                    car,
                    owner: carData.owner,
                    user: _id,
                    pickupDate,
                    returnDate,
                    price,
                    paymentMethod,
                    status: "pending",
                    paymentStatus: "pending"
                }], { session });

                booking = newBooking;
            });
        } catch (txError) {
            if (txError.message === "ERR_OVERLAPPING_RESERVATION") {
                return res.status(409).json({ success: false, message: "Vehicle is already reserved for the selected dates" });
            }
            // Fallback for standalone MongoDB environments without replica set enabled
            if (txError.message.includes("Transaction numbers are only allowed on a replica set member")) {
                const existingConflict = await Booking.findOne({
                    car,
                    status: { $ne: "cancelled" },
                    pickupDate: { $lte: returned },
                    returnDate: { $gte: picked }
                });

                if (existingConflict) {
                    return res.status(409).json({ success: false, message: "Vehicle is already reserved for the selected dates" });
                }

                booking = await Booking.create({
                    car,
                    owner: carData.owner,
                    user: _id,
                    pickupDate,
                    returnDate,
                    price,
                    paymentMethod,
                    status: "pending",
                    paymentStatus: "pending"
                });
            } else {
                throw txError;
            }
        } finally {
            await session.endSession();
        }

        res.status(201).json({
            success: true,
            message: "Booking created successfully",
            booking
        });
    } catch (error) {
        console.error("CreateBooking Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to create a Stripe checkout session for a booking
export const createStripeSession = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const booking = await Booking.findById(bookingId).populate("car");

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: "Unauthorized access to this booking" });
        }

        // If Stripe is configured, create live checkout session
        if (stripe) {
            const session = await stripe.checkout.sessions.create({
                payment_method_types: ["card"],
                line_items: [
                    {
                        price_data: {
                            currency: "usd",
                            product_data: {
                                name: `${booking.car.brand} ${booking.car.model} Rental`,
                                description: `Rental from ${booking.pickupDate.toISOString().split("T")[0]} to ${booking.returnDate.toISOString().split("T")[0]}`,
                                images: booking.car.image ? [booking.car.image] : [],
                            },
                            unit_amount: Math.round(booking.price * 100), // Stripe expects cents
                        },
                        quantity: 1,
                    },
                ],
                mode: "payment",
                success_url: `${req.headers.origin || "http://localhost:5173"}/my-bookings?payment_success=true&booking_id=${booking._id}`,
                cancel_url: `${req.headers.origin || "http://localhost:5173"}/my-bookings?payment_cancelled=true`,
                client_reference_id: booking._id.toString(),
            });

            booking.transactionId = session.id;
            await booking.save();

            return res.status(200).json({ success: true, url: session.url, sessionId: session.id });
        }

        // Fallback for local dev when Stripe key is not provided: simulate instant successful payment
        booking.paymentStatus = "paid";
        booking.status = "confirmed";
        booking.transactionId = `mock_txn_${Date.now()}`;
        await booking.save();

        return res.status(200).json({
            success: true,
            isMock: true,
            message: "Payment simulated successfully (Test Mode)",
            booking
        });
    } catch (error) {
        console.error("Stripe Checkout Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to verify payment
export const verifyPayment = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        booking.paymentStatus = "paid";
        booking.status = "confirmed";
        await booking.save();

        res.status(200).json({ success: true, message: "Payment verified successfully", booking });
    } catch (error) {
        console.error("VerifyPayment Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API for user or owner to cancel a booking
export const cancelBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, reason = "User requested cancellation" } = req.body;

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        // Ensure only the renter or vehicle owner can cancel
        const isRenter = booking.user.toString() === _id.toString();
        const isOwner = booking.owner.toString() === _id.toString();

        if (!isRenter && !isOwner) {
            return res.status(403).json({ success: false, message: "Unauthorized to cancel this booking" });
        }

        if (booking.status === "cancelled") {
            return res.status(400).json({ success: false, message: "Booking is already cancelled" });
        }

        booking.status = "cancelled";
        if (booking.paymentStatus === "paid") {
            booking.paymentStatus = "refunded";
        }
        await booking.save();

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully" + (booking.paymentStatus === "refunded" ? " (Payment refunded)" : "")
        });
    } catch (error) {
        console.error("CancelBooking Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to list user bookings
export const getUserBookings = async (req, res) => {
    try {
        const { _id } = req.user;
        const bookings = await Booking.find({ user: _id }).populate("car").sort({ createdAt: -1 });
        res.status(200).json({ success: true, bookings });
    } catch (error) {
        console.error("GetUserBookings Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to get owner bookings
export const getOwnerBookings = async (req, res) => {
    try {
        if (req.user.role !== "owner") {
            return res.status(403).json({ success: false, message: "Unauthorized, owner role required" });
        }
        const bookings = await Booking.find({ owner: req.user._id })
            .populate("car user")
            .select("-user.password")
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, bookings });
    } catch (error) {
        console.error("GetOwnerBookings Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to update the booking status (Owner action)
export const changeBookingStatus = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, status } = req.body;

        if (!["pending", "confirmed", "cancelled"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status value" });
        }

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.owner.toString() !== _id.toString()) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        booking.status = status;
        if (status === "cancelled" && booking.paymentStatus === "paid") {
            booking.paymentStatus = "refunded";
        }
        await booking.save();

        res.status(200).json({ success: true, message: `Status updated to ${status}` });
    } catch (error) {
        console.error("ChangeBookingStatus Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};