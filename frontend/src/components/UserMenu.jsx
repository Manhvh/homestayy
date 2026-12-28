import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';

const UserMenu = ({ tone = 'light' }) => {
  const { user, isOwner, isAdmin, userRole, logout, navigate, openProfileModal } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const roleLabel =
    isAdmin || userRole === 'admin'
      ? 'Quản trị viên'
      : isOwner || userRole === 'hotelOwner'
      ? 'Đối tác chủ nhà'
      : 'Khách hàng';

  const roleBadge = () => {
    if (isAdmin || userRole === 'admin') {
      return <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded-[3px]">Admin</span>;
    }
    if (isOwner || userRole === 'hotelOwner') {
      return <span className="text-[10px] bg-[#F0F6FF] text-[#003B95] font-bold px-1.5 py-0.5 rounded-[3px]">Chủ nhà</span>;
    }
    return <span className="text-[10px] bg-[#003B95] text-[#FFB700] font-bold px-1.5 py-0.5 rounded-[3px]">Genius</span>;
  };

  const avatarUrl = user.image || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.username || 'User')}`;
  const isLightText = tone === 'light';

  return (
    <div className="relative" ref={menuRef}>
      {/* Booking.com style account trigger pill */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] transition cursor-pointer ${
          isLightText
            ? 'hover:bg-white/10 text-white'
            : 'hover:bg-[#F5F5F5] text-[#1A1A1A]'
        }`}
      >
        <img
          src={avatarUrl}
          alt={user.username || 'Avatar'}
          className="w-8 h-8 rounded-full object-cover border-2 border-[#FFB700] shrink-0"
        />
        <div className="hidden lg:flex flex-col items-start text-left leading-tight">
          <span className="text-xs font-bold max-w-[130px] truncate">
            {user.username || 'Tài khoản'}
          </span>
          <span className={`text-[11px] font-medium ${isLightText ? 'text-[#FFB700]' : 'text-[#006CE4]'}`}>
            {roleLabel}
          </span>
        </div>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-[8px] shadow-[0_8px_28px_rgba(0,0,0,0.16)] border border-[#E7E7E7] py-2 z-50 text-[#1A1A1A]">
          <div className="px-4 py-3 border-b border-[#E7E7E7] bg-[#F5F5F5]/70">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="font-bold text-sm text-[#1A1A1A] truncate">{user.username || 'Người dùng'}</p>
              {roleBadge()}
            </div>
            <p className="text-xs text-[#595959] truncate">{user.email}</p>
            {user.phone ? (
              <p className="text-xs text-[#006CE4] mt-1 truncate font-medium">SĐT: {user.phone}</p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  openProfileModal();
                  setIsOpen(false);
                }}
                className="text-[11px] text-[#006CE4] hover:underline mt-1 block text-left font-medium cursor-pointer"
              >
                + Thêm số điện thoại
              </button>
            )}
          </div>

          <div className="py-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                navigate('/profile');
                setIsOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 hover:bg-[#F0F6FF] hover:text-[#006CE4] flex items-center gap-3 transition cursor-pointer"
            >
              <span>Quản lý tài khoản & Mật khẩu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                navigate('/my-bookings');
                setIsOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 hover:bg-[#F0F6FF] hover:text-[#006CE4] flex items-center gap-3 transition cursor-pointer"
            >
              <span>Đặt chỗ & Chuyến đi</span>
            </button>

            {(isOwner || userRole === 'hotelOwner') && (
              <button
                type="button"
                onClick={() => {
                  navigate('/owner-dashboard');
                  setIsOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-[#F0F6FF] hover:text-[#003B95] flex items-center gap-3 transition cursor-pointer font-semibold text-[#003B95]"
              >
                <span>Kênh Quản trị Homestay</span>
              </button>
            )}

            {(isAdmin || userRole === 'admin') && (
              <button
                type="button"
                onClick={() => {
                  navigate('/admin');
                  setIsOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-rose-50 hover:text-rose-700 flex items-center gap-3 transition cursor-pointer font-semibold text-rose-600"
              >
                <span>Cổng Quản trị Admin</span>
              </button>
            )}
          </div>

          <div className="pt-1 border-t border-[#E7E7E7]">
            <button
              type="button"
              onClick={() => {
                logout();
                setIsOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-600 flex items-center gap-3 transition cursor-pointer text-sm font-medium"
            >
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
