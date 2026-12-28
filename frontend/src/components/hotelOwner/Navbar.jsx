import React from 'react'
import { Link } from 'react-router-dom'
import UserMenu from '../UserMenu.jsx'
import BrandLogo from '../BrandLogo.jsx'

const Navbar = () => {
  return (
    <div className='flex items-center justify-between px-4 md:px-8 border-b border-[#002B6B] py-3 bg-[#003B95] text-white transition-all duration-300'>
      <div className='flex items-center gap-3'>
        <Link to="/">
          <BrandLogo variant="light" />
        </Link>
        <span className='hidden sm:inline-flex items-center px-2.5 py-1 rounded-[4px] bg-white/15 border border-white/20 text-[11px] font-bold uppercase tracking-wide text-[#FFB700]'>
          Kênh Đối Tác Chủ Nhà
        </span>
      </div>
      <div className='flex items-center gap-3'>
        <Link
          to="/"
          className='hidden md:inline-flex items-center px-3 py-1.5 rounded-[4px] text-xs font-semibold text-white/90 hover:bg-white/10 transition'
        >
          Xem trang khách →
        </Link>
        <UserMenu tone="light" />
      </div>
    </div>
  )
}

export default Navbar
