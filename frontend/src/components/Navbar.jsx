import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppContext } from "../context/AppContext.jsx";
import UserMenu from "./UserMenu.jsx";
import BrandLogo from "./BrandLogo.jsx";

const SERVICE_TABS = [
  {
    name: "Trang chủ",
    path: "/",
    icon: (
      <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5V19m0-4h18m0 4v-5a3 3 0 00-3-3H6a3 3 0 00-3 3m4-7h10a2 2 0 012 2v2H5V9a2 2 0 012-2z" />
      </svg>
    ),
  },
  {
    name: "Phòng & Homestay",
    path: "/rooms",
    icon: (
      <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    name: "Trải nghiệm",
    path: "/experience",
    icon: (
      <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    name: "Cẩm nang du lịch",
    path: "/blog",
    icon: (
      <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    name: "Giới thiệu",
    path: "/about",
    icon: (
      <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const {
    user,
    isOwner,
    isAdmin,
    navigate,
    openLoginModal,
    openRegisterModal,
    setShowHotelRegistration,
  } = useAppContext();

  const handleListProperty = () => {
    if (isAdmin) {
      navigate("/admin");
    } else if (isOwner) {
      navigate("/owner-dashboard");
    } else if (user) {
      setShowHotelRegistration(true);
    } else {
      navigate("/host-partners");
    }
  };

  return (
    <header className="w-full bg-[#003B95] text-white relative z-40">
      {/* Row 1: Utility & Auth Bar (Booking.com layout) */}
      <div className="max-w-[1140px] mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-3">
        {/* Brand Wordmark + Custom Logo */}
        <Link
          to="/"
          onClick={() => window.scrollTo(0, 0)}
          className="inline-flex items-center hover:opacity-95 transition-opacity shrink-0"
          aria-label="ManhVHomestay Trang chủ"
        >
          <BrandLogo variant="light" />
        </Link>

        {/* Desktop Right Utilities */}
        <div className="hidden md:flex items-center gap-1.5 lg:gap-2">
          {/* Currency */}
          <span
            className="px-2.5 py-2 rounded-[4px] text-sm font-semibold text-white/95 hover:bg-white/10 transition cursor-default"
            title="Đơn vị tiền tệ: Việt Nam Đồng"
          >
            VND
          </span>

          {/* Vietnam Flag Circle */}
          <span
            className="w-9 h-9 rounded-full hover:bg-white/10 transition flex items-center justify-center cursor-default"
            title="Tiếng Việt (Việt Nam)"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" className="rounded-full shadow-xs" aria-hidden="true">
              <circle cx="12" cy="12" r="12" fill="#DA251D" />
              <path
                d="M12 5.4l1.68 5.17h5.44l-4.4 3.2 1.68 5.18L12 15.75l-4.4 3.2 1.68-5.18-4.4-3.2h5.44L12 5.4z"
                fill="#FFFF00"
              />
            </svg>
          </span>

          {/* Help Center (?) */}
          <Link
            to="/help-center"
            title="Trung tâm trợ giúp khách hàng"
            className="w-9 h-9 rounded-full hover:bg-white/10 transition flex items-center justify-center text-white"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </Link>

          {/* List your property */}
          <button
            type="button"
            onClick={handleListProperty}
            className="px-3 py-2 rounded-[4px] text-sm font-semibold text-white hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
          >
            {isOwner ? "Kênh Chủ nhà" : "Đăng ký Homestay"}
          </button>

          {/* Auth Buttons or User Menu */}
          {user ? (
            <div className="ml-1">
              <UserMenu />
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-1">
              <button
                type="button"
                onClick={openRegisterModal}
                className="px-3.5 py-1.5 text-sm font-semibold rounded-[4px] bg-white text-[#006CE4] hover:bg-[#F0F6FF] border border-[#006CE4] transition cursor-pointer"
              >
                Đăng ký
              </button>
              <button
                type="button"
                onClick={openLoginModal}
                className="px-3.5 py-1.5 text-sm font-semibold rounded-[4px] bg-white text-[#006CE4] hover:bg-[#F0F6FF] border border-[#006CE4] transition cursor-pointer"
              >
                Đăng nhập
              </button>
            </div>
          )}
        </div>

        {/* Mobile Right Controls */}
        <div className="flex md:hidden items-center gap-2">
          {user ? (
            <UserMenu />
          ) : (
            <button
              type="button"
              onClick={openLoginModal}
              className="px-3 py-1.5 text-xs font-semibold rounded-[4px] bg-white text-[#006CE4] hover:bg-[#F0F6FF] transition cursor-pointer"
            >
              Đăng nhập
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 rounded-[4px] hover:bg-white/10 text-white transition cursor-pointer"
            aria-label="Mở menu điều hướng"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              {isMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Row 2: Booking.com Pill Navigation Tabs */}
      <nav className="max-w-[1140px] mx-auto px-4 pb-3.5 pt-1">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5">
          {SERVICE_TABS.map((tab) => {
            const isActive =
              tab.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(tab.path);
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "border border-white bg-white/15 text-white"
                    : "border border-transparent text-white/95 hover:bg-white/10"
                }`}
              >
                {tab.icon}
                <span>{tab.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-black/50" onClick={() => setIsMenuOpen(false)}>
          <div
            className="w-72 max-w-[85vw] h-full bg-white text-[#1A1A1A] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#003B95] px-4 py-4 flex items-center justify-between">
              <BrandLogo variant="light" />
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="p-1.5 rounded-[4px] text-white hover:bg-white/15 cursor-pointer"
                aria-label="Đóng menu"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {SERVICE_TABS.map((tab) => {
                const isActive =
                  tab.path === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(tab.path);
                return (
                  <Link
                    key={tab.path}
                    to={tab.path}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-[6px] text-sm font-medium transition ${
                      isActive
                        ? "bg-[#F0F6FF] text-[#006CE4] font-semibold"
                        : "text-[#1A1A1A] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.name}</span>
                  </Link>
                );
              })}

              <hr className="my-3 border-[#E7E7E7]" />

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  handleListProperty();
                }}
                className="w-full text-left flex items-center gap-3 px-3.5 py-3 rounded-[6px] text-sm font-semibold text-[#003B95] hover:bg-[#F0F6FF] transition cursor-pointer"
              >
                <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>{isOwner ? "Kênh Chủ nhà" : "Đăng ký Homestay"}</span>
              </button>

              <Link
                to="/help-center"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-[6px] text-sm font-medium text-[#1A1A1A] hover:bg-[#F5F5F5] transition"
              >
                <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Trung tâm trợ giúp</span>
              </Link>
            </div>

            {!user && (
              <div className="p-4 border-t border-[#E7E7E7] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    openRegisterModal();
                  }}
                  className="py-2.5 text-sm font-semibold rounded-[4px] border border-[#006CE4] text-[#006CE4] hover:bg-[#F0F6FF] cursor-pointer"
                >
                  Đăng ký
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    openLoginModal();
                  }}
                  className="py-2.5 text-sm font-semibold rounded-[4px] bg-[#006CE4] text-white hover:bg-[#0057B8] cursor-pointer"
                >
                  Đăng nhập
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
