import User from "../models/User.js"
import bcrypt from "bcrypt"
import jwt from 'jsonwebtoken'
import Car from "../models/Car.js"

// generate JWT token with expiration
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// email validation helper
const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// register user
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password || password.length < 8) {
            return res.status(400).json({ success: false, message: 'Please provide all fields. Password must be at least 8 characters.' });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'User already exists with this email' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, password: hashedPassword });

        const token = generateToken(user._id.toString());
        res.status(201).json({ success: true, token });
    } catch (error) {
        console.error("Register Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

// login user
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }

        const token = generateToken(user._id.toString());
        res.status(200).json({ success: true, token });
    } catch (error) {
        console.error("Login Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

// get user data using jwt token
export const getUserData = async (req, res) => {
    try {
        const { user } = req;
        res.status(200).json({ success: true, user });
    } catch (error) {
        console.error("GetUserData Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}

// get cars list for user
export const getCars = async (req, res) => {
    try {
        const cars = await Car.find({ isAvailable: true });
        res.status(200).json({ success: true, cars });
    } catch (error) {
        console.error("GetCars Error:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}