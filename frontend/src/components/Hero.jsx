import React, { useState } from "react";
import { cities } from "../assets/assets";
import { useAppContext } from "../context/AppContext";
import { getLocalTodayYMD, getNextDayYMD } from "../utils/formatters";

const QUICK_CITIES = ["Đà Lạt", "Đà Nẵng", "Sa Pa", "Phú Quốc", "Hội An"];

const Hero = () => {
  const {
    navigate,
    axios,
    getToken,
    setSearchedCities,
    cities: dynamicCities,
    user,
    searchDates,
    setSearchDates,
  } = useAppContext();

  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState(() => searchDates?.checkIn || "");
  const [checkOut, setCheckOut] = useState(() => searchDates?.checkOut || "");
  const [guests, setGuests] = useState(() => Number(searchDates?.guests) || 2);

  const availableCities = dynamicCities && dynamicCities.length > 0 ? dynamicCities : cities;
  const today = getLocalTodayYMD();

  const updateGuests = (delta) => {
    setGuests((prev) => {
      const next = Math.max(1, Math.min(12, Number(prev) + delta));
      setSearchDates({ guests: next });
      return next;
    });
  };

  const onSearch = async (e) => {
    e.preventDefault();
    const cleanedDest = destination.trim();
    setSearchDates({
      checkIn: checkIn || "",
      checkOut: checkOut || "",
      guests: Number(guests) || 2,
    });

    const queryParams = new URLSearchParams();
    if (cleanedDest) queryParams.set("destination", cleanedDest);
    if (checkIn) queryParams.set("checkIn", checkIn);
    if (checkOut) queryParams.set("checkOut", checkOut);
    if (guests) queryParams.set("guests", String(guests));

    navigate(`/rooms?${queryParams.toString()}`);

    try {
      if (user && cleanedDest) {
        const token = await getToken();
        if (token) {
          await axios.post(
            "/api/user/store-recent-search",
            { recentSearchedCity: cleanedDest },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        }
      }
    } catch (err) {
      console.log(err.message);
    }

    if (cleanedDest) {
      setSearchedCities((prevSearchedCities) => {
        const updated = [...prevSearchedCities.filter((c) => c !== cleanedDest), cleanedDest];
        if (updated.length > 3) updated.shift();
        return updated;
      });
    }
  };

  return (
    <section className="w-full bg-white">
      {/* Booking.com Solid Deep Navy Hero Band */}
      <div className="w-full bg-[#003B95] text-white pt-6 pb-16 sm:pt-10 sm:pb-20">
        <div className="max-w-[1140px] mx-auto px-4">
          <h1 className="text-[32px] sm:text-[42px] lg:text-[48px] font-extrabold leading-[1.15] tracking-tight text-white">
            Tìm chỗ nghỉ tiếp theo
          </h1>
          <p className="text-base sm:text-[20px] lg:text-[22px] text-white/95 font-normal mt-2 max-w-3xl leading-snug">
            Tìm ưu đãi homestay, biệt thự nghỉ dưỡng và nhiều hơn nữa trên ManhVHomestay...
          </p>
        </div>
      </div>

      {/* Signature Overlapping Booking.com #FFB700 Yellow-Bordered Search Bar */}
      <div className="max-w-[1140px] mx-auto px-4 -mt-8 relative z-20">
        <form
          onSubmit={onSearch}
          className="bg-[#FFB700] p-1 rounded-[8px] shadow-[0_2px_12px_rgba(0,0,0,0.16)] flex flex-col lg:flex-row items-stretch gap-1"
        >
          {/* Segment 1: Destination */}
          <div className="relative flex-1 lg:flex-[1.35] bg-white rounded-[4px] px-3 py-2 flex items-center gap-2.5 border-2 border-transparent focus-within:border-[#006CE4] transition">
            <svg
              className="w-5 h-5 text-[#595959] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 10.5V19m0-4h18m0 4v-5a3 3 0 00-3-3H6a3 3 0 00-3 3m4-7h10a2 2 0 012 2v2H5V9a2 2 0 012-2z"
              />
            </svg>
            <div className="flex-1 min-w-0">
              <label htmlFor="destinationInput" className="block text-[11px] font-medium text-[#595959] leading-tight">
                Nhập điểm đến
              </label>
              <input
                id="destinationInput"
                type="text"
                list="destinations"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Bạn muốn đến đâu?"
                className="w-full text-sm font-semibold text-[#1A1A1A] placeholder:font-medium placeholder:text-[#595959] outline-none bg-transparent truncate"
              />
              <datalist id="destinations">
                {availableCities.map((city, index) => (
                  <option value={city} key={index} />
                ))}
              </datalist>
            </div>
            {destination && (
              <button
                type="button"
                onClick={() => setDestination("")}
                className="p-1 text-[#595959] hover:text-[#1A1A1A] cursor-pointer"
                aria-label="Xóa điểm đến"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Segment 2: Check-in — Check-out Dates */}
          <div className="flex-1 lg:flex-[1.5] bg-white rounded-[4px] px-3 py-2 flex items-center gap-2.5 border-2 border-transparent focus-within:border-[#006CE4] transition">
            <svg
              className="w-5 h-5 text-[#595959] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <div className="grid grid-cols-2 gap-2 flex-1 min-w-0 items-center">
              <div className="min-w-0">
                <label htmlFor="checkIn" className="block text-[11px] font-medium text-[#595959] leading-tight">
                  Ngày nhận phòng
                </label>
                <input
                  id="checkIn"
                  type="date"
                  value={checkIn}
                  min={today}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCheckIn(val);
                    const nextCheckOut = checkOut && val && checkOut <= val ? "" : checkOut;
                    if (nextCheckOut !== checkOut) setCheckOut(nextCheckOut);
                    setSearchDates({ checkIn: val, checkOut: nextCheckOut });
                  }}
                  className="w-full text-[13px] font-semibold text-[#1A1A1A] outline-none bg-transparent cursor-pointer"
                />
              </div>
              <div className="min-w-0 border-l border-[#E7E7E7] pl-2">
                <label htmlFor="checkOut" className="block text-[11px] font-medium text-[#595959] leading-tight">
                  Ngày trả phòng
                </label>
                <input
                  id="checkOut"
                  type="date"
                  value={checkOut}
                  min={getNextDayYMD(checkIn) || today}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCheckOut(val);
                    setSearchDates({ checkOut: val });
                  }}
                  className="w-full text-[13px] font-semibold text-[#1A1A1A] outline-none bg-transparent cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Segment 3: Guests Occupancy */}
          <div className="lg:w-[260px] shrink-0 bg-white rounded-[4px] px-3 py-2 flex items-center justify-between gap-2 border-2 border-transparent focus-within:border-[#006CE4] transition">
            <div className="flex items-center gap-2.5 min-w-0">
              <svg
                className="w-5 h-5 text-[#595959] shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-[#595959] leading-tight">
                  Khách & phòng
                </span>
                <span className="block text-sm font-semibold text-[#1A1A1A] truncate">
                  {guests} khách · 1 phòng
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => updateGuests(-1)}
                disabled={guests <= 1}
                className="w-7 h-7 rounded-[4px] border border-[#006CE4] text-[#006CE4] font-bold flex items-center justify-center hover:bg-[#F0F6FF] disabled:opacity-35 disabled:border-gray-300 disabled:text-gray-400 cursor-pointer"
                aria-label="Giảm số khách"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => updateGuests(1)}
                disabled={guests >= 12}
                className="w-7 h-7 rounded-[4px] border border-[#006CE4] text-[#006CE4] font-bold flex items-center justify-center hover:bg-[#F0F6FF] disabled:opacity-35 cursor-pointer"
                aria-label="Tăng số khách"
              >
                +
              </button>
            </div>
          </div>

          {/* Segment 4: Search CTA */}
          <button
            type="submit"
            className="bg-[#006CE4] hover:bg-[#0057B8] text-white font-semibold text-[18px] px-8 py-3.5 rounded-[4px] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
          >
            Tìm
          </button>
        </form>

        {/* Sub-bar row: Quick destinations */}
        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-3">

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-[#595959] mr-1">Tìm nhanh:</span>
            {QUICK_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => navigate(`/rooms?destination=${encodeURIComponent(city)}`)}
                className="px-3 py-1 rounded-full text-xs font-medium border border-[#E7E7E7] bg-white text-[#1A1A1A] hover:border-[#006CE4] hover:bg-[#F0F6FF] hover:text-[#006CE4] transition cursor-pointer"
              >
                {city}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
