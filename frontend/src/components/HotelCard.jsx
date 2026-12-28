import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'
import { useAppContext } from '../context/AppContext'

const getRatingText = (score) => {
  if (score >= 4.7) return 'Xuất sắc';
  if (score >= 4.3) return 'Tuyệt hảo';
  if (score >= 3.8) return 'Rất tốt';
  return 'Tốt';
};

const HotelCard = ({ room }) => {
  const { currency, isFavoriteRoom, toggleFavoriteRoom, searchDates } = useAppContext();
  const roomId = room.id || room._id;
  const hotel = room.hotel || {};
  const images = Array.isArray(room.images) && room.images.length > 0 ? room.images : [assets.roomImg1];
  const isFav = isFavoriteRoom(roomId);
  const revCount = room.reviewCount ?? (room.reviews?.length || 0);
  const hasReviews = revCount > 0 && Number(room.averageRating) > 0;
  const avgNum = hasReviews ? Number(room.averageRating) : 0;
  const avgRating = hasReviews ? avgNum.toFixed(1) : null;
  const hasSeasonal = Array.isArray(room.seasonalPricing) && room.seasonalPricing.length > 0;

  const buildRoomUrl = () => {
    const params = new URLSearchParams();
    if (searchDates?.checkIn) params.set("checkIn", searchDates.checkIn);
    if (searchDates?.checkOut) params.set("checkOut", searchDates.checkOut);
    if (searchDates?.guests) params.set("guests", String(searchDates.guests));
    const qs = params.toString();
    return `/rooms/${roomId}${qs ? `?${qs}` : ""}`;
  };

  return (
    <Link
      to={buildRoomUrl()}
      onClick={() => window.scrollTo(0, 0)}
      className="group w-full h-full bg-white rounded-[8px] border border-[#E7E7E7] shadow-[0_2px_8px_rgba(0,0,0,0.06)] hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)] transition-all duration-200 overflow-hidden flex flex-col"
    >
      {/* Card Image — 4:3 with floating circular wishlist button */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5] shrink-0">
        <img
          src={images[0]}
          alt={hotel.name || room.roomType || "ManhVHomestay"}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Booking.com floating circular heart button top-right */}
        <button
          type="button"
          onClick={(e) => toggleFavoriteRoom(roomId, e)}
          title={isFav ? "Bỏ yêu thích" : "Lưu phòng yêu thích"}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white shadow-md flex items-center justify-center transition cursor-pointer"
        >
          <svg
            className={`w-4 h-4 transition-colors ${
              isFav ? "text-[#D4111E] fill-[#D4111E]" : "text-[#1A1A1A] hover:text-[#D4111E]"
            }`}
            fill={isFav ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          {/* Genius / Deal micro-badges */}
          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span className="bg-[#003B95] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-[3px]">
              Genius
            </span>
            {hasSeasonal && (
              <span className="bg-[#008234] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px]">
                Có giá theo mùa
              </span>
            )}
          </div>

          {/* Property Name */}
          <h3 className="text-[15px] font-bold text-[#1A1A1A] group-hover:text-[#006CE4] transition-colors leading-snug line-clamp-1">
            {hotel.name || "ManhVHomestay"}
          </h3>

          {/* Location & Room Type */}
          <p className="text-xs text-[#595959] mt-0.5 truncate">
            {hotel.city || hotel.address || "Việt Nam"} · {room.roomType}
          </p>
          <p className="text-[11px] text-[#595959] mt-0.5">
            Tối đa {room.maxGuests || 2} khách · Chủ nhà: {hotel.owner?.username || "ManhVHomestay"}
          </p>

          {/* Signature Booking.com Square Navy Rating Badge */}
          <div className="flex items-center gap-2 mt-2.5">
            {hasReviews ? (
              <>
                <span
                  className="w-7 h-7 bg-[#003B95] text-white text-xs font-bold flex items-center justify-center rounded-t-[6px] rounded-br-[6px] rounded-bl-none shrink-0"
                  title={`Điểm đánh giá ${avgRating} / 5 sao`}
                >
                  {avgRating}
                </span>
                <div className="flex items-center gap-1 text-xs min-w-0">
                  <span className="font-semibold text-[#1A1A1A] truncate">
                    {getRatingText(avgNum)}
                  </span>
                  <span className="text-[#595959] shrink-0">· {revCount} đánh giá</span>
                </div>
              </>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#008234] bg-[#E8F5EC] px-2 py-0.5 rounded-[4px]">
                Mới trên ManhVHomestay
              </span>
            )}
          </div>
        </div>

        {/* Bottom-right Booking.com Price Block */}
        <div className="mt-4 pt-2.5 border-t border-[#F0F0F0] flex items-end justify-between gap-2">
          <span className="text-[11px] font-medium text-[#008234]">
            Hủy miễn phí
          </span>
          <div className="text-right">
            <span className="block text-[11px] text-[#595959] leading-none">Bắt đầu từ</span>
            <p className="text-[15px] font-bold text-[#1A1A1A] mt-0.5 leading-tight">
              {Number(room.pricePerNight).toLocaleString('vi-VN')} {currency}
              <span className="text-[11px] font-normal text-[#595959]"> /đêm</span>
            </p>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default HotelCard
