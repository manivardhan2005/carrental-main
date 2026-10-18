import imagekit from "../configs/imageKit.js";
import Booking from "../models/Booking.js";
import Car from "../models/Car.js"
import User from "../models/User.js";
import fs from "fs";

// api to change role of the user
export const changeRoleToOwner = async (req,res)=>{
    try {
        const {_id} = req.user;
        await User.findByIdAndUpdate(_id, {role: "owner"})
        res.json({success: true, message: "Now you can list cars"})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// api to list car

export const addCar = async (req,res)=>{
    const imageFile = req.file;
    try {
        const {_id} = req.user;
        if (!req.body.carData) {
            return res.status(400).json({success: false, message: "Car data is required"});
        }
        if (!imageFile) {
            return res.status(400).json({success: false, message: "Car image is required"});
        }

        let car = JSON.parse(req.body.carData);

        const fileBuffer = fs.readFileSync(imageFile.path)
        const response = await imagekit.upload({
            file: fileBuffer,
            fileName: imageFile.originalname,
            folder: "/cars"
          });

        // Clean up temporary disk file
        if (fs.existsSync(imageFile.path)) {
            fs.unlinkSync(imageFile.path);
        }

        // optimization through imagekit URL transformation
        var optimizedImageUrl = imagekit.url({
            path : response.filePath,
            transformation : [
                {width: '1280'}, // width resizing
                {quality: 'auto'}, // auto-compression
                {format: 'webp'} // convert to modern format
            ]
        });

        const image = optimizedImageUrl;
        await Car.create({...car, owner: _id, image})

        res.status(201).json({success: true, message: "Car added successfully"})
    } catch (error) {
        if (imageFile && fs.existsSync(imageFile.path)) {
            fs.unlinkSync(imageFile.path);
        }
        console.error("AddCar Error:", error.message);
        res.status(500).json({success: false, message: error.message})
    }
}

// api to list owner cars
export const getOwnerCars = async(req,res)=>{
    try {
        const {_id} = req.user;
        const cars = await Car.find({owner: _id})
        res.json({success: true, cars})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// Api to toggle car availability
export const toggleCarAvailability = async (req,res)=>{
    try {
        const {_id} = req.user;
        const {carId} = req.body;
        const car = await Car.findById(carId);

        // checkingif the car belongs to the user
        if(car.owner.toString() !== _id.toString()){
            return res.json({success: false, message: "Unauthorized"});
        }

        car.isAvailable = !car.isAvailable;
        await car.save()

        res.json({success: true,message: "Availability Toggled"})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// api to delete a car
export const deleteCar = async (req,res) => {
    try {
        const {_id} = req.user;
        const {carId} = req.body;
        const car = await Car.findById(carId);

        if(car.owner.toString() !== _id.toString()){
            return res.json({success: false, message: "Unauthorized"});
        }
        car.owner = null;
        car.isAvailable = false;
        await car.save()
        res.json({success: true,message: "Car removed"});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// api to get dashboard data
export const getDashboardData = async (req,res) => {
    try {
        const { _id, role } = req.user;
        if(role !== 'owner'){
            return res.json({success: false, message: "Unauthorized"})
        }
        const cars = await Car.find({owner: _id})
        const bookings = await Booking.find({owner: _id}).populate('car').sort({createdAt: -1});

        const pendingBookings = await Booking.find({owner: _id, status: "pending"})
        const completedBookings = await Booking.find({owner: _id,status: "confirmed"})

        //calculate monthlyrevenue from bookins where status is confirmed
        const monthlyRevenue = bookings.slice().filter(booking => booking.status === 'confirmed').reduce((acc,booking) => acc+booking.price,0)

        const dashboardData = {
            totalCars: cars.length,
            totalBookings: bookings.length,
            pendingBookings: pendingBookings.length,
            completedBookings: completedBookings.length,
            recentBookings: bookings.slice(0,3),
            monthlyRevenue
        }
        res.json({success: true, dashboardData})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// api to update user image
export const updateUserImage = async (req,res)=>{
    const imageFile = req.file;
    try {
        const {_id} = req.user;
        if (!imageFile) {
            return res.status(400).json({success: false, message: "Image is required"});
        }
        //upload image to imagekit
        const fileBuffer = fs.readFileSync(imageFile.path)
        const response = await imagekit.upload({
            file: fileBuffer,
            fileName: imageFile.originalname,
            folder: '/users'
        })

        // Clean up temporary disk file
        if (fs.existsSync(imageFile.path)) {
            fs.unlinkSync(imageFile.path);
        }

        // optimization through imagekit url transformations
        var optimizedImageUrl = imagekit.url({
            path: response.filePath,
            transformation: [
                {width: '400'},
                {quality: 'auto'},
                {format: 'webp'}
            ]
        })

        const image = optimizedImageUrl;
        await User.findByIdAndUpdate(_id, {image});
        res.status(200).json({success: true, message: "Image updated successfully"})
    } catch (error) {
        if (imageFile && fs.existsSync(imageFile.path)) {
            fs.unlinkSync(imageFile.path);
        }
        console.error("UpdateUserImage Error:", error.message);
        res.status(500).json({success: false, message: error.message})
    }
}