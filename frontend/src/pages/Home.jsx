import React from 'react'
import Hero from '../components/Hero'
import WhyAndOffers from '../components/WhyAndOffers'
import PopularDestinations from '../components/PopularDestinations'
import FeaturedDestination from '../components/FeaturedDestination'

const Home = () => {
  return (
    <div className="bg-white">
      <Hero />
      <WhyAndOffers />
      <PopularDestinations />
      <FeaturedDestination />
    </div>
  )
}

export default Home
