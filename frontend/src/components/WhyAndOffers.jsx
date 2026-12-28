import React from "react";
import { useAppContext } from "../context/AppContext";

const VALUE_PROPS = [
  {
    title: "Đặt ngay, thanh toán linh hoạt",
    desc: "Thanh toán trực tuyến VNPay bảo mật hoặc trả trực tiếp tại homestay, miễn phí hủy trước ngày nhận phòng.",
    icon: (
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <rect x="6" y="10" width="28" height="24" rx="4" fill="#DBEAFE" stroke="#003B95" strokeWidth="2" />
        <path d="M6 17H34" stroke="#003B95" strokeWidth="2" />
        <path d="M13 6V12M27 6V12" stroke="#003B95" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="32" cy="30" r="8" fill="#FFB700" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M29 30L31.2 32.2L35.2 28.2" stroke="#003B95" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "Đánh giá xác thực từ khách đã ở",
    desc: "100% nhận xét và số sao đều đến từ khách hàng đã có đơn đặt phòng xác nhận thực tế tại ManhVHomestay.",
    icon: (
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <circle cx="22" cy="22" r="16" fill="#FEF3C7" />
        <path
          d="M22 10L25.4 17L33 18.1L27.5 23.4L28.8 31L22 27.4L15.2 31L16.5 23.4L11 18.1L18.6 17L22 10Z"
          fill="#FFB700"
          stroke="#003B95"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: "Chống trùng lịch, giá mùa minh bạch",
    desc: "Khóa phòng tức thời chống đặt trùng và tự động bóc tách bảng giá lễ Tết từng đêm rõ ràng.",
    icon: (
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <circle cx="22" cy="22" r="16" fill="#DBEAFE" />
        <path
          d="M11 22L22 12L33 22V33H25V25H19V33H11V22Z"
          fill="#006CE4"
          stroke="#003B95"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M9 22L22 10.5L35 22" stroke="#FFB700" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "Hỗ trợ khách hàng tận tâm 24/7",
    desc: "Đội ngũ chăm sóc khách hàng và mạng lưới chủ nhà kiểm duyệt luôn đồng hành giải đáp mọi thắc mắc.",
    icon: (
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <circle cx="22" cy="22" r="16" fill="#E0F2FE" />
        <path d="M12 24V22C12 16.477 16.477 12 22 12C27.523 12 32 16.477 32 22V24" stroke="#003B95" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="9" y="21" width="5" height="9" rx="2.5" fill="#006CE4" />
        <rect x="30" y="21" width="5" height="9" rx="2.5" fill="#006CE4" />
        <path d="M32 30C32 32.5 29.5 34 25 34H22" stroke="#FFB700" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
];

const WhyAndOffers = () => {
  const { navigate, user, isOwner, setShowHotelRegistration } = useAppContext();

  const handlePartnerCTA = () => {
    if (isOwner) {
      navigate("/owner-dashboard");
    } else if (user) {
      setShowHotelRegistration(true);
    } else {
      navigate("/host-partners");
    }
    window.scrollTo(0, 0);
  };

  return (
    <div className="bg-white">
      {/* Section 1: Why ManhVHomestay? (Booking.com 4 flat gray tiles) */}
      <section className="max-w-[1140px] mx-auto px-4 pt-10 pb-8">
        <h2 className="text-[22px] sm:text-2xl font-bold text-[#1A1A1A] mb-5">
          Vì sao nên chọn ManhVHomestay?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VALUE_PROPS.map((item) => (
            <div
              key={item.title}
              className="bg-[#F5F5F5] border border-[#E7E7E7] rounded-[8px] p-5 flex flex-col gap-3"
            >
              <div>{item.icon}</div>
              <div>
                <h3 className="text-[15px] font-bold text-[#1A1A1A] leading-snug mb-1.5">
                  {item.title}
                </h3>
                <p className="text-[13px] text-[#595959] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Offers (Booking.com 2-column horizontal promo cards) */}
      <section className="max-w-[1140px] mx-auto px-4 py-6">
        <div className="mb-4">
          <h2 className="text-[22px] sm:text-2xl font-bold text-[#1A1A1A]">Ưu đãi</h2>
          <p className="text-sm sm:text-[15px] text-[#595959] mt-0.5">
            Khuyến mãi, giảm giá và ưu đãi đặc biệt dành riêng cho bạn
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Offer Card 1 */}
          <div className="bg-white border border-[#E7E7E7] rounded-[8px] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
            <div className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-[#595959]">Ưu đãi Kỳ nghỉ Cuối tuần</span>
              <h3 className="text-[17px] sm:text-lg font-bold text-[#1A1A1A] mt-0.5 leading-snug">
                Khám phá homestay tuyển chọn toàn quốc
              </h3>
              <p className="text-[13px] text-[#595959] mt-1.5 leading-relaxed">
                Đặt phòng sớm tại Đà Lạt, Sa Pa, Phú Quốc, Hội An với bảng giá niêm yết minh bạch và thanh toán VNPay an toàn.
              </p>
              <button
                type="button"
                onClick={() => {
                  navigate("/rooms");
                  window.scrollTo(0, 0);
                }}
                className="mt-3.5 px-4 py-2 bg-[#006CE4] hover:bg-[#0057B8] text-white text-sm font-semibold rounded-[4px] transition cursor-pointer"
              >
                Khám phá ưu đãi
              </button>
            </div>
            <img
              src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=300&q=80"
              alt="Ưu đãi nghỉ dưỡng"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-[8px] object-cover shrink-0"
            />
          </div>

          {/* Offer Card 2 */}
          <div className="bg-white border border-[#E7E7E7] rounded-[8px] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
            <div className="flex-1 min-w-0">
              <span className="inline-block bg-[#008234] text-white text-[11px] font-semibold px-2 py-0.5 rounded-[3px]">
                Dành cho Chủ nhà
              </span>
              <h3 className="text-[17px] sm:text-lg font-bold text-[#1A1A1A] mt-1 leading-snug">
                Đăng ký miễn phí Homestay tại đây
              </h3>
              <p className="text-[13px] text-[#595959] mt-1.5 leading-relaxed">
                Quản lý phòng, lịch đặt dạng lưới tháng, cập nhật giá mùa và thống kê doanh thu 6 tháng hoàn toàn tự động.
              </p>
              <button
                type="button"
                onClick={handlePartnerCTA}
                className="mt-3.5 px-4 py-2 bg-[#006CE4] hover:bg-[#0057B8] text-white text-sm font-semibold rounded-[4px] transition cursor-pointer"
              >
                {isOwner ? "Vào Kênh Chủ nhà" : "Đăng ký Homestay"}
              </button>
            </div>
            <img
              src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=300&q=80"
              alt="Trở thành đối tác chủ nhà"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-[8px] object-cover shrink-0"
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default WhyAndOffers;
