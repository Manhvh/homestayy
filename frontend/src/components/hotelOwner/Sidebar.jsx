import React from "react";
import { assets } from "../../assets/assets";
import { NavLink } from "react-router-dom";

const Sidebar = () => {
  const sidebarLinks = [
    { name: "Tổng quan", path: "/owner-dashboard", icon: assets.dashboardIcon },
    { name: "Lịch đặt phòng", path: "/owner-dashboard/schedule", icon: assets.calenderIcon },
    { name: "Quản lý Homestay", path: "/owner-dashboard/manage-hotel", icon: assets.homeIcon },
    { name: "Danh sách phòng", path: "/owner-dashboard/list-room", icon: assets.listIcon },
    { name: "Đánh giá khách hàng", path: "/owner-dashboard/reviews", icon: assets.starIconFilled },
  ];

  return (
    <div className="md:w-64 w-16 border-r min-h-screen text-base border-gray-200 pt-4 flex flex-col bg-white">
      {sidebarLinks.map((item, index) => (
        <NavLink
          to={item.path}
          key={index}
          end={item.path === "/owner-dashboard"}
          className={({ isActive }) =>
            `flex items-center py-3.5 px-4 md:px-6 gap-3 transition-colors ${
              isActive 
                ? "border-r-4 bg-[#F0F6FF] border-[#003B95] text-[#003B95] font-semibold" 
                : "hover:bg-[#F5F5F5] text-[#1A1A1A]"
            }`
          }
        >
          <img src={item.icon} alt={item.name} className="h-5 w-5 object-contain" />
          <p className="md:block hidden text-sm">{item.name}</p>
        </NavLink>
      ))}
    </div>
  );
};

export default Sidebar;
