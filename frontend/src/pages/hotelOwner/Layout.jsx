import React, { useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import TailAdminShell from "../../components/dashboard/TailAdminShell";

const OWNER_MENU_GROUPS = [
  {
    title: "MENU",
    items: [
      {
        name: "Tổng quan & Đơn đặt",
        path: "/owner-dashboard",
        end: true,
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 12a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
          </svg>
        ),
      },
      {
        name: "Lịch đặt phòng",
        path: "/owner-dashboard/schedule",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        name: "Quản lý Homestay",
        path: "/owner-dashboard/manage-hotel",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        ),
      },
      {
        name: "Phòng & Bảng giá mùa",
        path: "/owner-dashboard/list-room",
        badge: "GIÁ MÙA",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5V19m0-4h18m0 4v-5a3 3 0 00-3-3H6a3 3 0 00-3 3m4-7h10a2 2 0 012 2v2H5V9a2 2 0 012-2z" />
          </svg>
        ),
      },
      {
        name: "Đánh giá khách hàng",
        path: "/owner-dashboard/reviews",
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        ),
      },
    ],
  },
];

const Layout = () => {
  const { isOwner, isAdmin, navigate } = useAppContext();

  useEffect(() => {
    if (!isOwner && !isAdmin) {
      navigate("/");
    }
  }, [isOwner, isAdmin, navigate]);

  return (
    <TailAdminShell
      portalLabel="Partner"
      portalSubtitle="Kênh Chủ Homestay"
      menuGroups={OWNER_MENU_GROUPS}
      showStorefrontLink={true}
      quickSummary="Kênh Đối tác ManhVHomestay đồng bộ lịch đặt phòng theo thời gian thực, hỗ trợ cập nhật giá mùa, duyệt đơn và xác nhận hoàn tiền VNPay."
    />
  );
};

export default Layout;
