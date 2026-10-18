import React, { useEffect, useState } from 'react'
import Title from '../components/Title'
import { assets, dummyCarData } from '../assets/assets'
import CarCard from '../components/CarCard'
import { useSearchParams } from 'react-router-dom'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'
import { motion } from 'motion/react'

const Cars = () => {

  const [searchParams] = useSearchParams()
  const pickupLocation = searchParams.get('pickupLocation')
  const pickupDate = searchParams.get('pickupDate')
  const returnDate = searchParams.get('returnDate')

  const {cars, axios} = useAppContext()

  const [input, setInput] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  const isSearchData = pickupLocation && pickupDate && returnDate
  const [filteredCars, setFilteredCars] = useState([])

  const categories = ['All', 'SUV', 'Sedan', 'Hatchback', 'Luxury', 'Electric']

  const applyFilter = ()=>{
    let filtered = cars.slice()

    if (selectedCategory !== 'All') {
      filtered = filtered.filter(car => 
        car.category?.toLowerCase() === selectedCategory.toLowerCase()
      )
    }

    if (input.trim() !== '') {
      const query = input.toLowerCase()
      filtered = filtered.filter(car =>
        car.brand.toLowerCase().includes(query)
        || car.model.toLowerCase().includes(query)
        || car.category.toLowerCase().includes(query)
        || car.transmission.toLowerCase().includes(query)
        || car.location.toLowerCase().includes(query)
      )
    }

    setFilteredCars(filtered)
  }

  const searchCarAvailability = async ()=>{
    try {
      const {data} = await axios.post('/api/booking/check-availability',{
        location: pickupLocation, 
        pickupDate, 
        returnDate
      })
      if(data.success){
        setFilteredCars(data.availableCars)
        if(data.availableCars.length === 0){
          toast('No cars available for the selected dates')
        }
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(()=>{
    if (isSearchData) {
      searchCarAvailability()
    }
  },[])

  useEffect(()=>{
    if (!isSearchData || input || selectedCategory !== 'All') {
      applyFilter()
    }
  },[input, selectedCategory, cars])

  return (
    <div>
      <motion.div
      initial={{opacity: 0, y: 30}}
      animate={{opacity: 1,y: 0}}
      transition={{duration: 0.6, ease: 'easeOut'}}
      className='flex flex-col items-center py-16 bg-light max-md:px-4'>
        
        <Title title='Explore Our Fleet' subTitle='Browse top-rated vehicles available with real-time reservation confirmation' />
        
        {/* Search bar */}
        <motion.div
        initial={{opacity: 0, y: 20}}
        animate={{opacity: 1,y: 0}}
        transition={{duration: 0.5, delay: 0.2}}
        className='flex items-center bg-white px-5 mt-6 max-w-140 w-full h-12 rounded-full shadow-xs border border-gray-100'>
          <img src={assets.search_icon} alt="" className='w-4.5 h-4.5 mr-2 opacity-60' />
          <input 
            onChange={(e)=> setInput(e.target.value)} 
            value={input} 
            type="text" 
            placeholder='Search by make, model, category, or city...' 
            className='w-full h-full outline-none text-gray-700 text-sm' 
          />
          {input && (
            <button onClick={()=> setInput('')} className='text-xs text-gray-400 hover:text-gray-600 cursor-pointer'>Clear</button>
          )}
        </motion.div>

        {/* Category Pills */}
        <div className='flex gap-2 mt-4 flex-wrap justify-center'>
          {categories.map((cat)=>(
            <button
              key={cat}
              onClick={()=> setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                selectedCategory === cat 
                  ? 'bg-primary text-white shadow-xs' 
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

      </motion.div>  

      <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      transition={{duration: 0.5, delay: 0.4}}
      className='px-6 md:px-16 lg:px-24 xl:px-32 mt-10'>
        <div className='flex justify-between items-center xl:px-20 max-w-7xl mx-auto'>
          <p className='text-gray-500 font-medium text-sm'>
            Showing <span className='text-gray-900 font-semibold'>{filteredCars.length}</span> vehicle{filteredCars.length === 1 ? '' : 's'}
          </p>
          {(input || selectedCategory !== 'All') && (
            <button 
              onClick={()=>{ setInput(''); setSelectedCategory('All'); }}
              className='text-xs text-primary hover:underline cursor-pointer font-medium'
            >
              Reset Filters
            </button>
          )}
        </div>

        {filteredCars.length === 0 ? (
          <div className='py-24 text-center text-gray-400'>
            <p className='text-base font-medium'>No vehicles match your criteria</p>
            <p className='text-xs text-gray-400 mt-1'>Try broadening your search or resetting active filters.</p>
          </div>
        ) : (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-6 xl:px-20 max-w-7xl mx-auto'>
            {filteredCars.map((car,index)=>(
              <motion.div key={car._id || index}
              initial={{opacity: 0, y: 20}}
              animate={{opacity: 1,y: 0}}
              transition={{duration: 0.4, delay: 0.05 * index}}
              >
                  <CarCard car={car} />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

    </div>
  )
}

export default Cars
