import React, { useEffect, useState } from 'react'
import { assets } from '../assets/assets'
import Title from '../components/Title'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'
import { motion } from 'motion/react'
import { useSearchParams } from 'react-router-dom'

const MyBookings = () => {
  const { axios, user, currency } = useAppContext()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()

  const fetchMyBookings = async () => {
    try {
      setLoading(true)
      const { data } = await axios.get('/api/booking/user')
      if (data.success) {
        setBookings(data.bookings)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setLoading(false)
    }
  }

  // Handle post-payment redirect
  useEffect(() => {
    const paymentSuccess = searchParams.get('payment_success')
    const bookingId = searchParams.get('booking_id')

    if (paymentSuccess && bookingId) {
      axios.post('/api/booking/verify-payment', { bookingId })
        .then(() => {
          toast.success("Payment completed successfully!")
          setSearchParams({})
          fetchMyBookings()
        })
        .catch(err => console.error(err))
    }
  }, [searchParams])

  useEffect(() => {
    if (user) fetchMyBookings()
  }, [user])

  // Handle Booking Cancellation
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return

    try {
      const { data } = await axios.post('/api/booking/cancel', { bookingId })
      if (data.success) {
        toast.success(data.message)
        fetchMyBookings()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }

  // Handle Pay Now for pending payment
  const handlePayNow = async (bookingId) => {
    try {
      const { data } = await axios.post('/api/booking/stripe-checkout', { bookingId })
      if (data.url) {
        window.location.href = data.url
      } else if (data.isMock) {
        toast.success("Payment simulated successfully!")
        fetchMyBookings()
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }

  // Print/Download Receipt
  const handlePrintReceipt = (booking) => {
    window.print()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className='px-6 md:px-16 lg:px-24 xl:px-32 2xl:px-48 mt-16 text-sm max-w-7xl'
    >
      <Title title='My Bookings' subTitle='View, pay, and manage your vehicle reservations' align="left" />

      {loading ? (
        <div className='py-20 text-center text-gray-400'>Loading your reservations...</div>
      ) : bookings.length === 0 ? (
        <div className='py-20 text-center text-gray-500'>
          <p className='text-lg font-medium'>No bookings yet</p>
          <p className='text-sm text-gray-400 mt-1'>Browse our fleet to reserve your first vehicle!</p>
        </div>
      ) : (
        <div>
          {bookings.map((booking, index) => {
            const car = booking.car || {
              brand: 'Vehicle',
              model: 'Listing Removed',
              image: assets.car_image1,
              year: '',
              category: 'Standard',
              location: 'N/A'
            }

            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                key={booking._id}
                className='grid grid-cols-1 md:grid-cols-4 gap-6 p-6 border border-bordercolor rounded-xl mt-5 first:mt-10 bg-white shadow-xs'
              >
                {/* Car Image + Info */}
                <div className='md:col-span-1'>
                  <div className='rounded-lg overflow-hidden mb-3 aspect-video bg-gray-100'>
                    <img src={car.image || assets.car_image1} alt={car.brand} className='w-full h-full object-cover' />
                  </div>
                  <p className='text-lg font-semibold text-gray-800'>{car.brand} {car.model}</p>
                  <p className='text-gray-500 text-xs mt-0.5'>{car.year} • {car.category} • {car.location}</p>
                </div>

                {/* Booking info */}
                <div className='md:col-span-2 space-y-3'>
                  <div className='flex items-center gap-2 flex-wrap'>
                    <span className='px-2.5 py-1 bg-gray-100 text-gray-700 font-medium rounded-md text-xs'>
                      Ref: #{booking._id.slice(-6).toUpperCase()}
                    </span>

                    {/* Booking Status Badge */}
                    <span className={`px-2.5 py-1 text-xs rounded-full font-medium capitalize ${
                      booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                      booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {booking.status}
                    </span>

                    {/* Payment Status Badge */}
                    <span className={`px-2.5 py-1 text-xs rounded-full font-medium capitalize ${
                      booking.paymentStatus === 'paid' ? 'bg-blue-100 text-blue-700' :
                      booking.paymentStatus === 'refunded' ? 'bg-purple-100 text-purple-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      Payment: {booking.paymentStatus || 'Pending'}
                    </span>
                  </div>

                  <div className='flex items-start gap-2 pt-2'>
                    <img src={assets.calendar_icon_colored} alt="" className='w-4 h-4 mt-0.5' />
                    <div>
                      <p className='text-gray-400 text-xs font-medium'>Rental Period</p>
                      <p className='text-gray-700 font-medium'>
                        {new Date(booking.pickupDate).toLocaleDateString()} to {new Date(booking.returnDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className='flex items-start gap-2'>
                    <img src={assets.location_icon_colored} alt="" className='w-4 h-4 mt-0.5' />
                    <div>
                      <p className='text-gray-400 text-xs font-medium'>Pickup Location</p>
                      <p className='text-gray-700'>{car.location}</p>
                    </div>
                  </div>
                </div>

                {/* Price & Actions */}
                <div className='md:col-span-1 flex flex-col justify-between items-end max-md:items-start gap-4'>
                  <div className='text-right max-md:text-left'>
                    <p className='text-xs text-gray-400'>Total Rental Price</p>
                    <h1 className='text-2xl font-bold text-primary mt-0.5'>{currency}{booking.price}</h1>
                    <p className='text-xs text-gray-400 mt-1'>Booked on {booking.createdAt?.split('T')[0]}</p>
                  </div>

                  {/* Action Buttons */}
                  <div className='flex flex-col gap-2 w-full sm:w-auto'>
                    {booking.paymentStatus !== 'paid' && booking.status !== 'cancelled' && (
                      <button
                        onClick={() => handlePayNow(booking._id)}
                        className='px-4 py-1.5 text-xs font-medium bg-primary text-white rounded-lg hover:bg-primary-dull transition-colors cursor-pointer text-center'
                      >
                        Pay Online (Stripe)
                      </button>
                    )}

                    {booking.status !== 'cancelled' && (
                      <button
                        onClick={() => handleCancelBooking(booking._id)}
                        className='px-4 py-1.5 text-xs font-medium border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer text-center'
                      >
                        Cancel Reservation
                      </button>
                    )}

                    {(booking.status === 'confirmed' || booking.paymentStatus === 'paid') && (
                      <button
                        onClick={() => handlePrintReceipt(booking)}
                        className='px-4 py-1.5 text-xs font-medium border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer text-center'
                      >
                        Print Receipt
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}

export default MyBookings

