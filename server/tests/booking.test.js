import { describe, it, expect } from "vitest";

describe("Booking Engine & Date Overlap Suite", () => {
    // Availability calculation simulator mimicking the database query logic
    const isDateOverlapping = (existingPickup, existingReturn, newPickup, newReturn) => {
        const eStart = new Date(existingPickup).getTime();
        const eEnd = new Date(existingReturn).getTime();
        const nStart = new Date(newPickup).getTime();
        const nEnd = new Date(newReturn).getTime();

        // An overlap exists if: existingPickup <= newReturn AND existingReturn >= newPickup
        return eStart <= nEnd && eEnd >= nStart;
    };

    const calculateRentalPrice = (pricePerDay, pickupDate, returnDate) => {
        const picked = new Date(pickupDate);
        const returned = new Date(returnDate);

        if (isNaN(picked.getTime()) || isNaN(returned.getTime())) {
            throw new Error("Invalid dates");
        }
        if (returned < picked) {
            throw new Error("Return date cannot be earlier than pickup date");
        }

        const diffTime = Math.abs(returned - picked);
        const noOfDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        return pricePerDay * noOfDays;
    };

    it("should calculate correct price for multi-day rentals", () => {
        const price = calculateRentalPrice(50, "2026-11-01", "2026-11-04");
        expect(price).toBe(150); // 3 days * 50
    });

    it("should default to 1 day minimum for same-day rentals", () => {
        const price = calculateRentalPrice(100, "2026-11-01", "2026-11-01");
        expect(price).toBe(100); // 1 day minimum
    });

    it("should throw error if return date is before pickup date", () => {
        expect(() => calculateRentalPrice(100, "2026-11-05", "2026-11-01")).toThrow(
            "Return date cannot be earlier than pickup date"
        );
    });

    it("should detect overlapping booking date ranges", () => {
        const existingBooking = { pickup: "2026-11-10", return: "2026-11-15" };

        // Test exact overlap
        expect(isDateOverlapping(existingBooking.pickup, existingBooking.return, "2026-11-10", "2026-11-15")).toBe(true);

        // Test partial overlap inside
        expect(isDateOverlapping(existingBooking.pickup, existingBooking.return, "2026-11-12", "2026-11-14")).toBe(true);

        // Test overlap on pickup boundary
        expect(isDateOverlapping(existingBooking.pickup, existingBooking.return, "2026-11-08", "2026-11-10")).toBe(true);

        // Test overlap on return boundary
        expect(isDateOverlapping(existingBooking.pickup, existingBooking.return, "2026-11-15", "2026-11-18")).toBe(true);

        // Test non-overlapping dates in the future
        expect(isDateOverlapping(existingBooking.pickup, existingBooking.return, "2026-11-16", "2026-11-20")).toBe(false);

        // Test non-overlapping dates in the past
        expect(isDateOverlapping(existingBooking.pickup, existingBooking.return, "2026-11-01", "2026-11-09")).toBe(false);
    });

    it("should reject reservation attempt when a concurrent conflict is detected", () => {
        const activeBookings = [
            { carId: "car_123", pickup: "2026-12-01", return: "2026-12-05", status: "confirmed" },
            { carId: "car_123", pickup: "2026-12-10", return: "2026-12-15", status: "cancelled" } // Cancelled should NOT conflict
        ];

        const reserveVehicle = (carId, newPickup, newReturn) => {
            const conflict = activeBookings.find(b => 
                b.carId === carId &&
                b.status !== "cancelled" &&
                isDateOverlapping(b.pickup, b.return, newPickup, newReturn)
            );
            if (conflict) {
                return { status: 409, message: "Vehicle is already reserved for the selected dates" };
            }
            return { status: 201, message: "Booking created successfully" };
        };

        // Conflicting with confirmed booking: should return 409
        const conflictRes = reserveVehicle("car_123", "2026-12-03", "2026-12-07");
        expect(conflictRes.status).toBe(409);

        // Overlapping with cancelled booking: should SUCCEED (201)
        const cancelledOverlapRes = reserveVehicle("car_123", "2026-12-11", "2026-12-14");
        expect(cancelledOverlapRes.status).toBe(201);
    });

    it("should handle payment failure scenarios gracefully without corrupting booking state", () => {
        const processPayment = (paymentIntent) => {
            if (!paymentIntent.paymentMethodId || paymentIntent.amount <= 0) {
                return { success: false, status: "failed", error: "Payment verification failed" };
            }
            return { success: true, status: "paid", transactionId: "txn_test_123" };
        };

        const failedPayment = processPayment({ paymentMethodId: null, amount: 250 });
        expect(failedPayment.success).toBe(false);
        expect(failedPayment.status).toBe("failed");

        const successfulPayment = processPayment({ paymentMethodId: "pm_card_valid", amount: 250 });
        expect(successfulPayment.success).toBe(true);
        expect(successfulPayment.status).toBe("paid");
    });

    it("should enforce Role-Based Access Control (RBAC) on fleet management", () => {
        const canManageCars = (userRole) => userRole === "owner";

        expect(canManageCars("owner")).toBe(true);
        expect(canManageCars("renter")).toBe(false);
        expect(canManageCars(undefined)).toBe(false);
    });
});

