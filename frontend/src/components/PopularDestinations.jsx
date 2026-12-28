import React, { useMemo } from "react";
import { useAppContext } from "../context/AppContext";

const TRENDING_DESTINATIONS = [
  {
    city: "Đà Lạt",
    subtitle: "Thành phố ngàn hoa & săn mây",
    image:
      "https://images.unsplash.com/photo-1583417319070-4a69db38a482?q=80&w=1200&auto=format&fit=crop",
  },
  {
    city: "Phú Quốc",
    subtitle: "Đảo ngọc hoàng hôn & bungalow biển",
    image:
      "https://images.unsplash.com/photo-1540202404-a2f29016b523?q=80&w=1200&auto=format&fit=crop",
  },
  {
    city: "Sa Pa",
    subtitle: "Ruộng bậc thang & bản làng Tây Bắc",
    image:
      "https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=1000&auto=format&fit=crop",
  },
  {
    city: "Hội An",
    subtitle: "Phố cổ đèn lồng & ven sông bình yên",
    image:
      "https://images.unsplash.com/photo-1557750255-c76072a7aad1?q=80&w=1000&auto=format&fit=crop",
  },
  {
    city: "Đà Nẵng",
    subtitle: "Biển xanh Mỹ Khê & bán đảo Sơn Trà",
    image:
      "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?q=80&w=1000&auto=format&fit=crop",
  },
];

const EXPLORE_VIETNAM = [
  {
    city: "Đà Lạt",
    image:
      "https://images.unsplash.com/photo-1583417319070-4a69db38a482?q=80&w=600&auto=format&fit=crop",
  },
  {
    city: "Hà Nội",
    image:
      "https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?q=80&w=600&auto=format&fit=crop",
  },
  {
    city: "Phú Quốc",
    image:
      "https://images.unsplash.com/photo-1540202404-a2f29016b523?q=80&w=600&auto=format&fit=crop",
  },
  {
    city: "Sa Pa",
    image:
      "https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=600&auto=format&fit=crop",
  },
  {
    city: "Hội An",
    image:
      "https://images.unsplash.com/photo-1557750255-c76072a7aad1?q=80&w=600&auto=format&fit=crop",
  },
  {
    city: "Đà Nẵng",
    image:
      "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?q=80&w=600&auto=format&fit=crop",
  },
];

const VietnamFlagIcon = () => (
  <svg width="20" height="14" viewBox="0 0 24 16" className="rounded-[2px] shadow-xs inline-block shrink-0" aria-hidden="true">
    <rect width="24" height="16" fill="#DA251D" />
    <path
      d="M12 3.2l1.15 3.55h3.73l-3.02 2.2 1.15 3.55L12 10.3l-3.01 2.2 1.15-3.55-3.02-2.2h3.73L12 3.2z"
      fill="#FFFF00"
    />
  </svg>
);

const PopularDestinations = () => {
  const { rooms, navigate } = useAppContext();

  const countRoomsByCity = useMemo(() => {
    const exact = {};
    for (const item of [...TRENDING_DESTINATIONS, ...EXPLORE_VIETNAM]) {
      const target = item.city.toLowerCase();
      exact[item.city] = (rooms || []).filter((r) => {
        const c = (r.hotel?.city || "").toLowerCase();
        const a = (r.hotel?.address || "").toLowerCase();
        return c.includes(target) || a.includes(target);
      }).length;
    }
    return exact;
  }, [rooms]);

  const goCity = (city) => {
    navigate(`/rooms?destination=${encodeURIComponent(city)}`);
    window.scrollTo(0, 0);
  };

  return (
    <div className="bg-white">
      {/* Booking.com Trending Destinations — Iconic 2 + 3 Bento Photo Grid */}
      <section className="max-w-[1140px] mx-auto px-4 py-7">
        <div className="mb-4">
          <h2 className="text-[22px] sm:text-2xl font-bold text-[#1A1A1A]">
            Điểm đến đang thịnh hành
          </h2>
          <p className="text-sm sm:text-[15px] text-[#595959] mt-0.5">
            Các lựa chọn phổ biến nhất cho du khách từ Việt Nam
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {TRENDING_DESTINATIONS.map((item, index) => {
            const isTopRow = index < 2;
            const roomCount = countRoomsByCity[item.city] || 0;
            return (
              <div
                key={item.city}
                onClick={() => goCity(item.city)}
                className={`group relative rounded-[8px] overflow-hidden cursor-pointer border border-[#E7E7E7] hover:border-[#FFB700] transition-all duration-300 ${
                  isTopRow ? "lg:col-span-3 h-[240px] sm:h-[260px]" : "lg:col-span-2 h-[210px] sm:h-[225px]"
                }`}
              >
                <img
                  src={item.image}
                  alt={item.city}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Booking.com top dark gradient overlay for crisp white title */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/10 to-black/35" />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white drop-shadow-xs flex items-center gap-2">
                    <span>{item.city}</span>
                    <VietnamFlagIcon />
                  </h3>
                  {roomCount > 0 && (
                    <span className="bg-[#003B95]/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-[4px] backdrop-blur-xs">
                      {roomCount} phòng sẵn sàng
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3.5 left-4 right-4">
                  <p className="text-xs text-white/95 font-medium drop-shadow-xs truncate">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Booking.com Explore Vietnam — 6-Column Compact City Strip */}
      <section className="max-w-[1140px] mx-auto px-4 py-6">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-[22px] sm:text-2xl font-bold text-[#1A1A1A]">
              Khám phá Việt Nam
            </h2>
            <p className="text-sm sm:text-[15px] text-[#595959] mt-0.5">
              Các điểm đến phổ biến này có rất nhiều điều chờ đón bạn
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigate("/rooms");
              window.scrollTo(0, 0);
            }}
            className="text-sm font-semibold text-[#006CE4] hover:underline whitespace-nowrap cursor-pointer"
          >
            Xem tất cả →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {EXPLORE_VIETNAM.map((item) => {
            const roomCount = countRoomsByCity[item.city] || 0;
            return (
              <div
                key={item.city}
                onClick={() => goCity(item.city)}
                className="group cursor-pointer"
              >
                <div className="aspect-[4/3] rounded-[8px] overflow-hidden border border-[#E7E7E7] mb-2">
                  <img
                    src={item.image}
                    alt={item.city}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <h3 className="text-[15px] font-bold text-[#1A1A1A] group-hover:text-[#006CE4] transition-colors">
                  {item.city}
                </h3>
                <p className="text-xs text-[#595959] mt-0.5">
                  {roomCount > 0 ? `${roomCount} phòng homestay` : "Khám phá ngay"}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default PopularDestinations;
