import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";

const TailAdminShell = ({
  portalLabel = "Admin",
  portalSubtitle = "ManhVHomestay",
  menuGroups = [],
  showStorefrontLink = false,
  quickSummary = "",
}) => {
  const { user, logout, navigate } = useAppContext();
  const location = useLocation();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  // Flatten all nav items for ⌘K / Ctrl+K instant command search
  const allItems = menuGroups.flatMap((g) => g.items || []);
  const matchingItems = searchQuery.trim()
    ? allItems.filter((item) =>
        item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : allItems;

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileOpen(false);
    setIsSearchFocused(false);
  }, [location.pathname]);

  // ⌘K / Ctrl+K shortcut for TailAdmin Command Search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchFocused(true);
      } else if (e.key === "Escape") {
        setIsSearchFocused(false);
        setSearchQuery("");
        setIsProfileOpen(false);
        setIsNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Outside click handlers
  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setIsSearchFocused(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const avatarUrl =
    user?.image ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      user?.username || "User"
    )}`;

  const displayName = user?.fullName || user?.username || "Tài khoản";

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (matchingItems.length > 0) {
      navigate(matchingItems[0].path);
      setSearchQuery("");
      setIsSearchFocused(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F9FAFB] text-gray-800">
      {/* Mobile Sidebar Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* TailAdmin Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-gray-200 bg-white transition-all duration-300 lg:static lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${isSidebarCollapsed ? "w-[275px] lg:w-[84px]" : "w-[275px]"}`}
      >
        {/* Sidebar Top Brand Header (TailAdmin signature icon + wordmark) */}
        <div
          className={`flex h-[70px] shrink-0 items-center border-b border-gray-100 px-5 ${
            isSidebarCollapsed ? "lg:justify-center lg:px-3" : "justify-between"
          }`}
        >
          <Link
            to={allItems[0]?.path || "/"}
            className="flex items-center gap-2.5 min-w-0"
            title={`ManhVHomestay — ${portalLabel}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#465FFF] text-white shadow-[0_2px_6px_rgba(70,95,255,0.35)]">
              <svg width="20" height="20" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                <path
                  d="M5.5 16.2L18 6.5L30.5 16.2"
                  stroke="#FFB700"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 28.5V16.8L18 23.4L26.5 16.8V28.5"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>

            {!isSidebarCollapsed && (
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-bold tracking-tight text-gray-900 truncate">
                    ManhV<span className="text-[#465FFF]">Homestay</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-[#ECF3FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#465FFF]">
                    {portalLabel}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 truncate">{portalSubtitle}</p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 lg:hidden cursor-pointer"
            aria-label="Đóng thanh điều hướng"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable Menu Groups */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          {menuGroups.map((group) => (
            <div key={group.title} className="mb-6 last:mb-0">
              <p
                className={`mb-2.5 text-[11px] font-medium uppercase tracking-wider text-gray-400 ${
                  isSidebarCollapsed ? "lg:text-center lg:px-0 px-3" : "px-3"
                }`}
              >
                {isSidebarCollapsed ? (
                  <span className="hidden lg:inline">•••</span>
                ) : null}
                <span className={isSidebarCollapsed ? "lg:hidden" : ""}>
                  {group.title}
                </span>
              </p>

              <ul className="flex flex-col gap-1">
                {group.items.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.end}
                      title={isSidebarCollapsed ? item.name : undefined}
                      className={({ isActive }) =>
                        `group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          isSidebarCollapsed ? "lg:justify-center lg:px-0" : "gap-3"
                        } ${
                          isActive
                            ? "bg-[#ECF3FF] text-[#465FFF] font-semibold"
                            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center transition-colors ${
                              isActive
                                ? "text-[#465FFF]"
                                : "text-gray-500 group-hover:text-gray-800"
                            }`}
                          >
                            {item.icon}
                          </span>
                          <span
                            className={`flex-1 truncate ${
                              isSidebarCollapsed ? "lg:hidden" : ""
                            }`}
                          >
                            {item.name}
                          </span>
                          {item.badge && !isSidebarCollapsed && (
                            <span className="ml-auto rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-green-600">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Sidebar Actions */}
        <div className="border-t border-gray-100 p-4 space-y-1.5">
          {showStorefrontLink && (
            <Link
              to="/"
              title="Xem trang khách hàng"
              className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition ${
                isSidebarCollapsed ? "lg:justify-center lg:px-0" : "gap-3"
              }`}
            >
              <svg className="h-5 w-5 shrink-0 text-gray-500" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span className={isSidebarCollapsed ? "lg:hidden" : ""}>Trang khách hàng</span>
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            title="Đăng xuất khỏi hệ thống"
            className={`w-full flex items-center rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition cursor-pointer ${
              isSidebarCollapsed ? "lg:justify-center lg:px-0" : "gap-3"
            }`}
          >
            <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className={isSidebarCollapsed ? "lg:hidden" : ""}>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
        {/* TailAdmin Sticky Top Header */}
        <header className="sticky top-0 z-30 flex h-[70px] w-full shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 md:px-6">
          {/* Left: Sidebar Toggle + Command Search Bar */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Desktop collapse toggle */}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              className="hidden lg:flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-gray-200 bg-white text-gray-500 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 hover:text-gray-800 transition cursor-pointer"
              aria-label="Thu gọn hoặc mở rộng thanh bên"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h10M4 18h16" />
              </svg>
            </button>

            {/* Mobile drawer toggle */}
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="flex lg:hidden h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-gray-200 bg-white text-gray-500 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* TailAdmin Command Search Bar */}
            <div ref={searchBoxRef} className="relative hidden md:block w-full max-w-[400px]">
              <form
                onSubmit={handleSearchSubmit}
                className="flex h-10 items-center rounded-[10px] border border-gray-200 bg-white px-3 shadow-[0_1px_2px_rgba(16,24,40,0.05)] focus-within:border-[#465FFF] focus-within:ring-2 focus-within:ring-[#465FFF]/15 transition"
              >
                <svg className="h-4 w-4 shrink-0 text-gray-400 mr-2.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm nhanh mục quản lý..."
                  className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 outline-none"
                />
                <kbd className="ml-2 hidden xl:inline-flex shrink-0 items-center rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] font-medium text-gray-500">
                  ⌘ K
                </kbd>
              </form>

              {isSearchFocused && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-gray-200 bg-white p-2 shadow-lg z-50">
                  <p className="px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-gray-400">
                    Đi nhanh tới phân hệ
                  </p>
                  {matchingItems.length === 0 ? (
                    <p className="px-2.5 py-2 text-xs text-gray-400">Không có mục phù hợp</p>
                  ) : (
                    <div className="space-y-0.5">
                      {matchingItems.map((item) => (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            navigate(item.path);
                            setSearchQuery("");
                            setIsSearchFocused(false);
                          }}
                          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-gray-700 hover:bg-[#ECF3FF] hover:text-[#465FFF] transition cursor-pointer"
                        >
                          <span className="h-4 w-4 shrink-0 text-gray-400">{item.icon}</span>
                          <span className="font-medium">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Header Controls (TailAdmin rounded-[10px] icon buttons + Profile Dropdown) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {showStorefrontLink && (
              <Link
                to="/"
                title="Mở trang Khách hàng"
                className="hidden sm:flex h-10 items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition"
              >
                <svg className="h-4 w-4 text-gray-500" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                <span>Trang khách</span>
              </Link>
            )}

            {/* Notification Bell with TailAdmin orange ping dot */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                className="relative flex h-10 w-10 items-center justify-center rounded-[10px] border border-gray-200 bg-white text-gray-500 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 hover:text-gray-800 transition cursor-pointer"
                aria-label="Thông báo hệ thống"
              >
                <span className="absolute top-2 right-2 flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-400" />
                </span>
                <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl z-50">
                  <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-800">Trạng thái hệ thống</p>
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-600">
                      Hoạt động tốt
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-gray-600">
                    {quickSummary ||
                      "Hệ thống ManhVHomestay đang đồng bộ dữ liệu đặt phòng, thanh toán VNPay và ảnh Cloudinary theo thời gian thực."}
                  </p>
                </div>
              )}
            </div>

            {/* TailAdmin User Profile Trigger */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-[10px] p-1 pr-2 hover:bg-gray-50 transition cursor-pointer"
              >
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-9 w-9 rounded-lg object-cover border border-gray-200"
                />
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-sm font-medium text-gray-800 max-w-[130px] truncate">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-gray-400">{portalLabel}</p>
                </div>
                <svg
                  className={`hidden sm:block h-4 w-4 text-gray-400 transition-transform ${
                    isProfileOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl z-50">
                  <div className="px-3 py-2.5 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-800 truncate">{displayName}</p>
                    <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                  </div>
                  <div className="py-1 space-y-0.5">
                    {showStorefrontLink && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setIsProfileOpen(false);
                            navigate("/profile");
                          }}
                          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                        >
                          Hồ sơ & Đổi mật khẩu
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsProfileOpen(false);
                            navigate("/my-bookings");
                          }}
                          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                        >
                          Chuyến đi cá nhân
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileOpen(false);
                        logout();
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 md:p-6">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default TailAdminShell;
