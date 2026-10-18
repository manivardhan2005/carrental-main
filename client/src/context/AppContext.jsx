import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios"
import { toast } from "react-hot-toast"
import { useNavigate } from "react-router-dom"  

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL

export const AppContext = createContext();

export const AppProvider = ({children})=>{

    const navigate = useNavigate()
    const currency = import.meta.env.VITE_CURRENCY || '$'

    const [token, setToken] = useState(null)
    const [user, setUser] = useState(null)
    const [isOwner, setIsOwner] = useState(false)
    const [showLogin, setShowLogin] = useState(false)
    const [pickupDate, setPickupDate] = useState('')
    const [returnDate, setReturnDate] = useState('')

    const [cars,setCars] = useState([])

    // function to check if user is logged in 
    const fetchUser = async ()=>{
        try {
            const {data} = await axios.get('/api/user/data')
            if(data.success){
                setUser(data.user)
                setIsOwner(data.user.role === 'owner')
            }else{
                navigate('/')
            }
        } catch (error) {
            if (error.response?.status === 401) {
                localStorage.removeItem('token')
                setToken(null)
                setUser(null)
                setIsOwner(false)
            } else {
                toast.error(error.response?.data?.message || error.message)
            }
        }
    }

    // function to fetch all cars from the server
    const fetchCars = async ()=>{
        try {
            const {data} = await axios.get('/api/user/cars')
            data.success ? setCars(data.cars) : toast.error(data.message)
        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
        }
    }

    // function to log out user
    const logout = ()=>{
        localStorage.removeItem('token')
        setToken(null)
        setUser(null)
        setIsOwner(false)
        delete axios.defaults.headers.common['Authorization']
        toast.success('You have been logged out')
    }

    // use effect to retrieve the token from localstorage
    useEffect(()=>{
        const savedToken = localStorage.getItem('token')
        if (savedToken) setToken(savedToken)
        fetchCars()
    },[])

    // use effect to fetch user data when token is available
    useEffect(()=>{
        if(token){
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
            fetchUser()
        } else {
            delete axios.defaults.headers.common['Authorization']
        }
    },[token])

    const value = {
        navigate, currency, axios, user, setUser, token, setToken, isOwner, setIsOwner, fetchUser, showLogin, setShowLogin, logout, fetchCars, cars, setCars, pickupDate, setPickupDate, returnDate, setReturnDate
    }

    return (
        <AppContext.Provider value={value}>
            { children }
        </AppContext.Provider>
    )
}

export const useAppContext = ()=>{
    return useContext(AppContext)
}