import React from "react";
import { Link } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import TailAdminShell from "../../components/dashboard/TailAdminShell";

const ADMIN_MENU_GROUPS = [
  {
    title: "MENU",
    items: [
      {
        name: "Tổng quan thống kê",
        path: "/admin",
        end: true,
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 12a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
          </svg>
        ),
      },
      {
        name: "Quản lý Doanh thu",
        path: "/admin/revenue",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ),
      },
      {
        name: "Quản lý Người dùng",
        path: "/admin/users",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        ),
      },
      {
        name: "Duyệt tin Homestay",
        path: "/admin/hotels",
        badge: "DUYỆT",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        ),
      },
      {
        name: "Quản lý Danh mục",
        path: "/admin/categories",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        ),
      },
      {
        name: "Thống kê Đánh giá",
        path: "/admin/reviews",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        ),
      },
    ],
  },
];

const AdminLayout = () => {
  const { isAdmin, isOwner, user } = useAppContext();

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F9FAFB] p-6 text-center">
        <div className="max-w-md w-full rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-xl bg-[#ECF3FF] text-[#465FFF] flex items-center justify-center mb-4">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Yêu cầu đăng nhập</h2>
          <p className="text-gray-500 mb-6 text-sm leading-relaxed">
            Vui lòng đăng nhập với tài khoản Quản trị viên để truy cập bảng điều khiển hệ thống ManhVHomestay.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-6 py-2.5 bg-[#465FFF] hover:bg-[#3641F5] text-white rounded-xl text-sm font-medium transition"
          >
            Quay về Trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F9FAFB] p-6 text-center">
        <div className="max-w-md w-full rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Truy cập bị từ chối</h2>
          <p className="text-gray-500 mb-6 text-sm leading-relaxed">
            {isOwner
              ? "Tài khoản của bạn là Đối tác Chủ nhà. Khu vực này chỉ dành riêng cho Quản trị viên cấp cao."
              : "Tài khoản của bạn là Khách hàng thông thường và không có quyền truy cập khu vực Quản trị viên."}
          </p>
          <div className="flex items-center justify-center gap-3">
            {isOwner && (
              <Link
                to="/owner-dashboard"
                className="px-5 py-2.5 bg-[#465FFF] hover:bg-[#3641F5] text-white rounded-xl text-sm font-medium transition"
              >
                Đến Kênh Chủ nhà
              </Link>
            )}
            <Link
              to="/"
              className="px-5 py-2.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-sm font-medium transition"
            >
              Quay về Trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TailAdminShell
      portalLabel="Admin"
      portalSubtitle="Quản trị hệ thống"
      menuGroups={ADMIN_MENU_GROUPS}
      showStorefrontLink={false}
      quickSummary="Cổng quản trị ManhVHomestay đang hoạt động bình thường. Kiểm tra mục Duyệt tin Homestay và Người dùng để xử lý các yêu cầu mới."
    />
  );
};

export default AdminLayout;
