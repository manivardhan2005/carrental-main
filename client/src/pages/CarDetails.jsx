import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets, dummyCarData } from '../assets/assets'
import Loader from '../components/Loader'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'
import { motion } from 'motion/react'

const CarDetails = () => {

  const {id} = useParams()
  const {cars, axios, pickupDate, setPickupDate, returnDate, setReturnDate} = useAppContext()
  const navigate = useNavigate();
  const [car, setCar] = useState(null)
  const currency = import.meta.env.VITE_CURRENCY
  const [paymentOption, setPaymentOption] = useState('card')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Calculate rental duration and price breakdown
  const rentalDays = (pickupDate && returnDate && new Date(returnDate) >= new Date(pickupDate))
    ? Math.max(1, Math.ceil((new Date(returnDate) - new Date(pickupDate)) / (1000 * 60 * 60 * 24)))
    : 1

  const basePrice = (car?.pricePerDay || 0) * rentalDays
  const serviceFee = Math.round(basePrice * 0.05)
  const totalPrice = basePrice + serviceFee

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!pickupDate || !returnDate) {
      return toast.error("Please select both pickup and return dates")
    }
    if (new Date(returnDate) < new Date(pickupDate)) {
      return toast.error("Return date must be on or after pickup date")
    }

    try {
      setIsSubmitting(true)
      const { data } = await axios.post('/api/booking/create', {
        car: id,
        pickupDate,
        returnDate,
        paymentMethod: paymentOption
      })

      if (data.success) {
        toast.success(data.message || "Booking reserved successfully!")

        if (paymentOption === 'card' && data.booking?._id) {
          try {
            const checkoutRes = await axios.post('/api/booking/stripe-checkout', {
              bookingId: data.booking._id
            })
            if (checkoutRes.data.url) {
              window.location.href = checkoutRes.data.url
              return
            } else if (checkoutRes.data.isMock) {
              toast.success("Payment verified (Test Mode)!")
            }
          } catch (err) {
            console.warn("Payment flow note:", err.message)
          }
        }
        navigate('/my-bookings')
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    setCar(cars.find(car => car._id === id))
  }, [cars, id])

  return car ? (
    <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-16'>

        <button onClick={()=> navigate(-1)} className='flex items-center gap-2 mb-6 text-gray-500 cursor-pointer'>
          <img src={assets.arrow_icon} alt="" className='rotate-180 opacity-65' />
          Back to all cars
        </button>

        <div className='grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12'>
            {/* left : Car Image & Details */}
            <motion.div
            initial={{opacity: 0, y: 30}}
            animate={{opacity: 1,y: 0}}
            transition={{duration: 0.6}}
            className='lg:col-span-2'>
              <motion.img 
              initial={{scale: 0.98, opacity: 0}}
              animate={{opacity: 1,scale: 1}}
              transition={{duration: 0.5}}
              src={car.image} alt="" className='w-full h-auto md:max-h-100 
              object-cover rounded-xl mb-6 shadow-md'/>
              <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              transition={{duration: 0.5, delay: 0.2}}
              className='space-y-6'>
                <div>
                  <h1 className='text-3xl font-bold'>{car.brand} {car.model}</h1>
                  <p className='text-gray-500 text-lg'>{car.category}  {car.year}</p>
                </div>

                <hr className='border-bordercolor my-6' />

                <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
                  {[
                    {icon: assets.users_icon, text: `${car.seating_capacity} Seats`},
                    {icon: assets.fuel_icon, text: car.fuel_type},
                    {icon: assets.car_icon, text: car.transmission},
                    {icon: assets.location_icon, text: car.location}
                  ].map((item, index)=>(
                    <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1,y: 0}}
                    transition={{duration: 0.4}}
                    key={index} className='flex flex-col items-center bg-light p-4 rounded-lg'> 
                        <img src={item.icon} alt="" className='h-5 mb-2'/>
                        {item.text}
                    </motion.div>
                  ))}
                </div>

                  {/* Description */}
                  <div>
                    <h1 className='text-xl font-medium mb-3'>Description</h1>
                    <p className='text-gray-500'>{car.description}</p>
                  </div>
                  
                  {/* Features */}
                  <div>
                    <h1 className='text-xl font-medium mb-3'>Features</h1>
                    <ul className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                      {
                        ["360 Camera","Bluetooth","GPS","Heated Seats","Rear View Mirror"].map((item)=>(
                          <li key={item} className='flex items-center text-gray-500'>
                            <img src={assets.check_icon} className='h-4 mr-2' alt="" />
                            {item}
                          </li>
                        ))
                      }
                    </ul>
                  </div>

              </motion.div>
            </motion.div>

            {/* Right: Booking Form */}
            <motion.form
            initial={{opacity: 0, y: 30}}
            animate={{opacity: 1,y: 0}}
            transition={{duration: 0.6, delay: 0.5}}
            onSubmit={handleSubmit} className='shadow-lg h-max sticky top-18 rounded-xl p-6 space-y-5 text-gray-500 bg-white border border-gray-100'>

              <div className='flex items-baseline justify-between'>
                <p className='text-2xl text-gray-800 font-semibold'>{currency}{car.pricePerDay} <span className='text-base text-gray-400 font-normal'>/ day</span></p>
                <span className='text-xs px-2.5 py-1 bg-green-50 text-green-700 rounded-full font-medium'>Available Now</span>
              </div>
              
              <hr className='border-bordercolor' />

              <div className='flex flex-col gap-1.5'>  
                  <label htmlFor="pickup-date" className='text-xs font-semibold text-gray-700 uppercase tracking-wider'>Pickup Date</label>
                  <input value={pickupDate} onChange={(e)=>setPickupDate(e.target.value)} type="date" className='border border-bordercolor px-3 py-2 rounded-lg text-sm text-gray-700 outline-none focus:border-primary'
                   required id='pickup-date' min={new Date().toISOString().split('T')[0]} />
              </div>

              <div className='flex flex-col gap-1.5'>  
                  <label htmlFor="return-date" className='text-xs font-semibold text-gray-700 uppercase tracking-wider'>Return Date</label>
                  <input value={returnDate} onChange={(e)=>setReturnDate(e.target.value)} type="date" className='border border-bordercolor px-3 py-2 rounded-lg text-sm text-gray-700 outline-none focus:border-primary'
                   required id='return-date' min={pickupDate || new Date().toISOString().split('T')[0]} />
              </div>

              {/* Payment Method Selector */}
              <div className='flex flex-col gap-1.5 pt-1'>
                <label className='text-xs font-semibold text-gray-700 uppercase tracking-wider'>Payment Method</label>
                <div className='grid grid-cols-2 gap-2 text-xs'>
                  <button
                    type='button'
                    onClick={()=> setPaymentOption('card')}
                    className={`py-2 px-3 rounded-lg border text-center font-medium transition-all ${
                      paymentOption === 'card' ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    Card / Stripe
                  </button>
                  <button
                    type='button'
                    onClick={()=> setPaymentOption('cash_on_pickup')}
                    className={`py-2 px-3 rounded-lg border text-center font-medium transition-all ${
                      paymentOption === 'cash_on_pickup' ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    Pay at Pickup
                  </button>
                </div>
              </div>

              {/* Live Price Breakdown */}
              <div className='bg-gray-50 rounded-lg p-3 space-y-2 text-xs text-gray-600 border border-gray-100'>
                <div className='flex justify-between'>
                  <span>{currency}{car.pricePerDay} × {rentalDays} day{rentalDays > 1 ? 's' : ''}</span>
                  <span className='font-medium text-gray-800'>{currency}{basePrice}</span>
                </div>
                <div className='flex justify-between'>
                  <span>Service & Insurance fee (5%)</span>
                  <span className='font-medium text-gray-800'>{currency}{serviceFee}</span>
                </div>
                <hr className='border-gray-200' />
                <div className='flex justify-between text-sm font-semibold text-gray-900'>
                  <span>Total Amount</span>
                  <span className='text-primary'>{currency}{totalPrice}</span>
                </div>
              </div>

              <button 
                type='submit' 
                disabled={isSubmitting}
                className='w-full bg-primary hover:bg-primary-dull disabled:opacity-50 transition-all py-3 font-medium text-white rounded-xl cursor-pointer shadow-md'
              >
                {isSubmitting ? 'Processing...' : paymentOption === 'card' ? 'Reserve & Pay Online' : 'Confirm Reservation'}
              </button>

              <p className='text-center text-xs text-gray-400'>Free cancellation up to 24 hours before pickup</p>

            </motion.form>
        </div>
    </div>
  ) : <Loader />
}

export default CarDetails
