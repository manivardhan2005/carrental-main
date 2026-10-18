import mongoose from "mongoose";
import bcrypt from "bcrypt";
import "dotenv/config";
import User from "../models/User.js";
import Car from "../models/Car.js";
import connectDB from "../configs/db.js";

const seedDatabase = async () => {
    try {
        console.log("Connecting to database for seeding...");
        await connectDB();

        // 1. Seed Demo Owner
        const ownerEmail = "owner@carrental.com";
        let owner = await User.findOne({ email: ownerEmail });
        if (!owner) {
            const hashedPassword = await bcrypt.hash("OwnerPass@123", 10);
            owner = await User.create({
                name: "Demo Fleet Owner",
                email: ownerEmail,
                password: hashedPassword,
                role: "owner"
            });
            console.log("Created demo owner account:", ownerEmail);
        } else {
            console.log("Demo owner already exists:", ownerEmail);
        }

        // 2. Seed Demo Renter
        const renterEmail = "renter@carrental.com";
        let renter = await User.findOne({ email: renterEmail });
        if (!renter) {
            const hashedPassword = await bcrypt.hash("RenterPass@123", 10);
            renter = await User.create({
                name: "Demo Renter",
                email: renterEmail,
                password: hashedPassword,
                role: "user"
            });
            console.log("Created demo renter account:", renterEmail);
        } else {
            console.log("Demo renter already exists:", renterEmail);
        }

        // 3. Seed Sample Fleet if empty
        const carCount = await Car.countDocuments();
        if (carCount === 0) {
            console.log("Seeding sample vehicle inventory...");
            const sampleCars = [
                {
                    owner: owner._id,
                    brand: "Tesla",
                    model: "Model 3",
                    year: 2024,
                    category: "Electric",
                    seating_capacity: 5,
                    fuel_type: "Electric",
                    transmission: "Automatic",
                    pricePerDay: 95,
                    location: "San Francisco",
                    description: "High-performance electric sedan featuring autopilot, all-glass roof, and premium connectivity.",
                    image: "https://ik.imagekit.io/hrv6mb1qc/cars/tesla_model3.webp",
                    isAvailable: true
                },
                {
                    owner: owner._id,
                    brand: "BMW",
                    model: "M4 Competition",
                    year: 2023,
                    category: "Luxury",
                    seating_capacity: 4,
                    fuel_type: "Petrol",
                    transmission: "Automatic",
                    pricePerDay: 150,
                    location: "Los Angeles",
                    description: "Twin-turbo executive sports coupe with leather interior and track-grade performance.",
                    image: "https://ik.imagekit.io/hrv6mb1qc/cars/bmw_m4.webp",
                    isAvailable: true
                },
                {
                    owner: owner._id,
                    brand: "Ford",
                    model: "Mustang GT",
                    year: 2023,
                    category: "Sports",
                    seating_capacity: 4,
                    fuel_type: "Petrol",
                    transmission: "Manual",
                    pricePerDay: 85,
                    location: "New York",
                    description: "Iconic American muscle car with a 5.0L V8 engine and track-tuned exhaust note.",
                    image: "https://ik.imagekit.io/hrv6mb1qc/cars/mustang_gt.webp",
                    isAvailable: true
                }
            ];

            await Car.insertMany(sampleCars);
            console.log(`Successfully seeded ${sampleCars.length} sample vehicles!`);
        } else {
            console.log(`Database already has ${carCount} cars listed.`);
        }

        console.log("Database seeding completed successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Seeding error:", error.message);
        process.exit(1);
    }
};

seedDatabase();
