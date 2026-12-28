import React from "react";
import HotelCard from "./HotelCard";
import { useAppContext } from "../context/AppContext";

const FeaturedDestination = () => {
  const { rooms, navigate } = useAppContext();

  if (!rooms || rooms.length === 0) return null;

  return (
    <section className="bg-white py-8">
      <div className="max-w-[1140px] mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[22px] sm:text-2xl font-bold text-[#1A1A1A]">
              Lưu trú được khách yêu thích
            </h2>
            <p className="text-sm sm:text-[15px] text-[#595959] mt-0.5">
              Những homestay và căn nghỉ dưỡng nổi bật đã được kiểm duyệt trên ManhVHomestay
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigate("/rooms");
              window.scrollTo(0, 0);
            }}
            className="text-sm font-semibold text-[#006CE4] hover:underline self-start sm:self-end cursor-pointer whitespace-nowrap"
          >
            Xem tất cả {rooms.length} phòng →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {rooms.slice(0, 8).map((room) => (
            <HotelCard key={room.id || room._id} room={room} />
          ))}
        </div>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              navigate("/rooms");
              window.scrollTo(0, 0);
            }}
            className="px-6 py-2.5 bg-[#006CE4] hover:bg-[#0057B8] text-white text-sm font-semibold rounded-[4px] transition cursor-pointer"
          >
            Khám phá thêm phòng trống
          </button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedDestination;
