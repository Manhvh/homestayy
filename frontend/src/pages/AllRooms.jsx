import React, { useMemo, useState, useEffect } from "react";
import { assets, facilityIcons } from "../assets/assets";
import { useSearchParams } from "react-router-dom";
import Pagination from "../components/Pagination";
import { useAppContext } from "../context/AppContext";
import { getLocalTodayYMD, getNextDayYMD, applyBookingDraftToSearchParams } from "../utils/formatters";

const PAGE_SIZE = 10;

const getScoreLabel = (score) => {
  if (score >= 4.7) return "Xuất sắc";
  if (score >= 4.3) return "Tuyệt hảo";
  if (score >= 3.8) return "Rất tốt";
  return "Tốt";
};

const CheckBox = ({ label, selected = false, onChange = () => { } }) => {
  return (
    <label className="flex gap-3 items-center cursor-pointer text-sm hover:bg-gray-50 p-2 rounded-lg transition-colors duration-200">
      <input 
        type="checkbox" 
        checked={selected} 
        onChange={(e) => onChange(e.target.checked, label)}
        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
      />
      <span className="font-medium select-none text-gray-700">{label}</span>
    </label>
  );
};

const RadioButton = ({ label, selected = false, onChange = () => { } }) => {
  return (
    <label className="flex gap-3 items-center cursor-pointer text-sm hover:bg-gray-50 p-2 rounded-lg transition-colors duration-200">
      <input 
        type="radio" 
        name="sortOption" 
        checked={selected} 
        onChange={() => onChange(label)}
        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 focus:ring-2"
      />
      <span className="font-medium select-none text-gray-700">{label}</span>
    </label>
  );
};

const AllRooms = () => {
  const { rooms, navigate, currency, fetchRooms, amenities: dynamicAmenities, favoriteRoomIds, isFavoriteRoom, toggleFavoriteRoom, searchDates, setSearchDates } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read URL query params
  const destinationQuery = searchParams.get('destination') || '';
  const checkInQuery = searchParams.get('checkIn') || '';
  const checkOutQuery = searchParams.get('checkOut') || '';
  const guestsQuery = searchParams.get('guests') || '';

  const [addressSearch, setAddressSearch] = useState(destinationQuery);
  const [openFilters, setOpenFilters] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    setAddressSearch(destinationQuery);
  }, [destinationQuery]);

  const [dateFilters, setDateFilters] = useState({
    checkIn: checkInQuery || searchDates?.checkIn || '',
    checkOut: checkOutQuery || searchDates?.checkOut || '',
  });

  const [guestsFilter, setGuestsFilter] = useState(guestsQuery ? Number(guestsQuery) : '');

  useEffect(() => {
    if (checkInQuery || checkOutQuery || guestsQuery) {
      setDateFilters((prev) => ({
        checkIn: checkInQuery || prev.checkIn,
        checkOut: checkOutQuery || prev.checkOut,
      }));
      if (guestsQuery) {
        setGuestsFilter(Number(guestsQuery));
      }
      setSearchDates((prev) => ({
        checkIn: checkInQuery || prev?.checkIn || '',
        checkOut: checkOutQuery || prev?.checkOut || '',
        guests: guestsQuery ? Number(guestsQuery) : prev?.guests || 2,
      }));
    }
  }, [checkInQuery, checkOutQuery, guestsQuery, setSearchDates]);

  const syncFilterQueryParams = (patch) => {
    setSearchParams((prev) => applyBookingDraftToSearchParams(prev, patch), { replace: true });
  };

  const handleViewRoomDetails = (roomId) => {
    const params = new URLSearchParams();
    const ci = dateFilters.checkIn || '';
    const co = dateFilters.checkOut || '';
    const g = guestsFilter || '';
    if (ci) params.set('checkIn', ci);
    if (co) params.set('checkOut', co);
    if (g) params.set('guests', String(g));
    const qs = params.toString();
    navigate(`/rooms/${roomId}${qs ? `?${qs}` : ''}`);
    window.scrollTo(0, 0);
  };

  const [selectedFilters, setSelectedFilters] = useState({
    roomType: [],
    amenities: [],
  });

  // Dynamic Price Range limits calculated from actual rooms list (no hardcoded 1.000.000 VNĐ cap)
  const MIN_PRICE_LIMIT = 0;
  const dynamicMaxPrice = useMemo(() => {
    const highest = (rooms || []).reduce(
      (max, r) => Math.max(max, Number(r.effectivePricePerNight ?? r.pricePerNight) || 0),
      0
    );
    if (highest <= 0) return 2000000;
    return Math.max(1000000, Math.ceil(highest / 100000) * 100000);
  }, [rooms]);

  // maxPrice === null means no upper limit (show all rooms up to dynamicMaxPrice)
  const [minPrice, setMinPrice] = useState(MIN_PRICE_LIMIT);
  const [maxPrice, setMaxPrice] = useState(null);
  const effectiveMaxPrice = maxPrice === null ? dynamicMaxPrice : maxPrice;

  const [selectedSort, setSelectedSort] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const roomTypes = useMemo(() => {
    const baseTypes = ["Phòng đơn", "Phòng đôi", "Villa", "Bungalow", "Căn hộ gia đình"];
    const dynamicTypes = Array.from(
      new Set(
        (rooms || [])
          .map((r) => r.roomType?.trim())
          .filter(Boolean)
      )
    );
    const merged = dynamicTypes.length > 0 ? dynamicTypes : baseTypes;
    return merged.map((t) => ({ label: t, value: t }));
  }, [rooms]);

  const sortOptions = [
    { label: "Giá: Thấp đến Cao", value: "price_asc" },
    { label: "Giá: Cao đến Thấp", value: "price_desc" },
    { label: "Mới nhất", value: "newest" },
  ];

  const amenityList = dynamicAmenities && dynamicAmenities.length > 0
    ? dynamicAmenities.map(a => a.name)
    : ["Free WiFi", "Free Breakfast", "Room Service", "Mountain View", "Pool Access"];

  // Fetch rooms whenever dates or destination in URL changes
  useEffect(() => {
    const params = {};
    if (destinationQuery) params.destination = destinationQuery;
    if (dateFilters.checkIn) params.checkIn = dateFilters.checkIn;
    if (dateFilters.checkOut) params.checkOut = dateFilters.checkOut;
    fetchRooms(params);
  }, [destinationQuery, dateFilters.checkIn, dateFilters.checkOut, fetchRooms]);

  // Handle filter changes
  const handleFilterChange = (checked, value, type) => {
    setSelectedFilters((prevFilters) => {
      const updatedFilters = { ...prevFilters };
      if (checked) {
        updatedFilters[type] = [...updatedFilters[type], value];
      } else {
        updatedFilters[type] = updatedFilters[type].filter(item => item !== value);
      }
      return updatedFilters;
    });
  };

  const handleSortChange = (sortOption) => {
    setSelectedSort(sortOption);
  };

  const filteredRooms = useMemo(() => {
    const query = (addressSearch || destinationQuery || '').trim().toLowerCase();

    return rooms
      .filter((room) => {
        if (selectedFilters.roomType.length > 0) {
          const matchesType = selectedFilters.roomType.some(
            (val) => room.roomType === val || room.roomType?.toLowerCase().includes(val.toLowerCase())
          );
          if (!matchesType) return false;
        }

        const price = Number(room.effectivePricePerNight ?? room.pricePerNight) || 0;
        if (price < minPrice) return false;
        if (maxPrice !== null && price > maxPrice) return false;

        if (selectedFilters.amenities.length > 0) {
          const hasAllAmenities = selectedFilters.amenities.every(
            (amenity) => room.amenities && room.amenities.includes(amenity)
          );
          if (!hasAllAmenities) return false;
        }

        if (query) {
          const matchesDest =
            (room.hotel?.address && room.hotel.address.toLowerCase().includes(query)) ||
            (room.hotel?.city && room.hotel.city.toLowerCase().includes(query)) ||
            (room.hotel?.name && room.hotel.name.toLowerCase().includes(query));
          if (!matchesDest) return false;
        }

        if (guestsFilter && (room.maxGuests || 2) < Number(guestsFilter)) {
          return false;
        }

        if (onlyFavorites && !isFavoriteRoom(room.id || room._id)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const priceA = Number(a.effectivePricePerNight ?? a.pricePerNight) || 0;
        const priceB = Number(b.effectivePricePerNight ?? b.pricePerNight) || 0;
        if (selectedSort === 'price_asc') return priceA - priceB;
        if (selectedSort === 'price_desc') return priceB - priceA;
        if (selectedSort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
        return 0;
      });
  }, [
    rooms,
    selectedFilters,
    selectedSort,
    destinationQuery,
    addressSearch,
    minPrice,
    maxPrice,
    guestsFilter,
    onlyFavorites,
    isFavoriteRoom,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFilters, selectedSort, destinationQuery, addressSearch, minPrice, maxPrice, guestsFilter, onlyFavorites]);

  const paginatedRooms = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredRooms.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredRooms, currentPage]);

  // Clear All Filters
  const clearFilters = () => {
    setSelectedFilters({
      roomType: [],
      amenities: [],
    });
    setAddressSearch('');
    setMinPrice(MIN_PRICE_LIMIT);
    setMaxPrice(null);
    setDateFilters({ checkIn: '', checkOut: '' });
    setGuestsFilter('');
    setSelectedSort('');
    setOnlyFavorites(false);
    setSearchDates({ checkIn: '', checkOut: '', guests: 2 });
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Booking.com Compact Navy Header Strip + Overlapping Yellow Search Bar */}
      <div className="w-full bg-[#003B95] pt-3 pb-10 px-4">
        <div className="max-w-[1140px] mx-auto text-white">
          <p className="text-xs text-white/80 mb-1">
            Trang chủ &gt; Tìm kiếm chỗ nghỉ tại ManhVHomestay
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {addressSearch || destinationQuery
              ? `${addressSearch || destinationQuery}: tìm thấy ${filteredRooms.length} chỗ nghỉ`
              : `Tìm thấy ${filteredRooms.length} phòng homestay đang mở`}
          </h1>
        </div>
      </div>

      {/* Overlapping Booking.com Yellow Compact Search Bar */}
      <div className="max-w-[1140px] mx-auto px-4 -mt-7 relative z-20 mb-6">
        <div className="bg-[#FFB700] p-1 rounded-[8px] shadow-[0_2px_10px_rgba(0,0,0,0.14)] grid grid-cols-1 md:grid-cols-12 gap-1">
          {/* Destination Input */}
          <div className="md:col-span-5 bg-white rounded-[4px] px-3 py-2 flex items-center gap-2 border-2 border-transparent focus-within:border-[#006CE4]">
            <svg className="w-5 h-5 text-[#595959] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z" />
            </svg>
            <input
              type="text"
              value={addressSearch}
              onChange={(e) => {
                const val = e.target.value;
                setAddressSearch(val);
                if (!val && destinationQuery) {
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.delete('destination');
                  setSearchParams(nextParams);
                }
              }}
              placeholder="Địa điểm, thành phố hoặc tên homestay..."
              className="w-full text-sm font-semibold text-[#1A1A1A] placeholder:font-normal placeholder:text-[#595959] outline-none bg-transparent"
            />
            {addressSearch && (
              <button
                type="button"
                onClick={() => {
                  setAddressSearch('');
                  if (destinationQuery) {
                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.delete('destination');
                    setSearchParams(nextParams);
                  }
                }}
                className="text-[#595959] hover:text-[#1A1A1A] text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
                title="Xóa tìm kiếm"
              >
                ✕
              </button>
            )}
          </div>

          {/* Dates */}
          <div className="md:col-span-4 bg-white rounded-[4px] px-3 py-1.5 grid grid-cols-2 gap-2 items-center border-2 border-transparent focus-within:border-[#006CE4]">
            <div className="min-w-0">
              <span className="block text-[10px] text-[#595959]">Nhận phòng</span>
              <input
                type="date"
                value={dateFilters.checkIn}
                min={getLocalTodayYMD()}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextCheckOut = dateFilters.checkOut && val && dateFilters.checkOut <= val ? '' : dateFilters.checkOut;
                  setDateFilters({ checkIn: val, checkOut: nextCheckOut });
                  setSearchDates({ checkIn: val, checkOut: nextCheckOut });
                  syncFilterQueryParams({ checkIn: val, checkOut: nextCheckOut });
                }}
                className="w-full text-xs font-semibold text-[#1A1A1A] outline-none bg-transparent cursor-pointer"
              />
            </div>
            <div className="min-w-0 border-l border-[#E7E7E7] pl-2">
              <span className="block text-[10px] text-[#595959]">Trả phòng</span>
              <input
                type="date"
                value={dateFilters.checkOut}
                min={getNextDayYMD(dateFilters.checkIn) || getLocalTodayYMD()}
                onChange={(e) => {
                  const val = e.target.value;
                  setDateFilters((prev) => ({ ...prev, checkOut: val }));
                  setSearchDates({ checkOut: val });
                  syncFilterQueryParams({ checkOut: val });
                }}
                className="w-full text-xs font-semibold text-[#1A1A1A] outline-none bg-transparent cursor-pointer"
              />
            </div>
          </div>

          {/* Guests + Reset */}
          <div className="md:col-span-3 flex gap-1">
            <select
              value={guestsFilter}
              onChange={(e) => {
                const nextGuests = e.target.value ? Number(e.target.value) : '';
                setGuestsFilter(nextGuests);
                setSearchDates({ guests: nextGuests || 2 });
                syncFilterQueryParams({ guests: nextGuests });
              }}
              className="flex-1 bg-white rounded-[4px] px-2.5 py-2 text-xs font-semibold text-[#1A1A1A] outline-none cursor-pointer"
            >
              <option value="">Tất cả số khách</option>
              <option value="1">1+ khách</option>
              <option value="2">2+ khách</option>
              <option value="3">3+ khách</option>
              <option value="4">4+ khách</option>
              <option value="6">6+ khách</option>
            </select>
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 bg-[#006CE4] hover:bg-[#0057B8] text-white text-xs font-semibold rounded-[4px] transition cursor-pointer whitespace-nowrap"
            >
              Đặt lại
            </button>
          </div>
        </div>
      </div>

      {/* Main Content — Classic Booking.com Left Sidebar + Right Property List */}
      <div className="max-w-[1140px] mx-auto px-4 pb-16 flex flex-col lg:flex-row items-start gap-6">
        {/* Left Filters Sidebar */}
        <aside className="bg-white w-full lg:w-[270px] shrink-0 rounded-[8px] border border-[#E7E7E7] text-[#1A1A1A] overflow-hidden">
          <div
            onClick={() => setOpenFilters(prev => !prev)}
            className={`flex items-center justify-between px-4 py-3.5 cursor-pointer hover:bg-[#F5F5F5] transition-colors select-none ${
              openFilters ? "border-b border-[#E7E7E7]" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-[#1A1A1A]">Chọn lọc theo:</p>
              <svg
                className={`w-4 h-4 text-[#595959] transition-transform duration-200 ${
                  openFilters ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearFilters();
              }}
              className="text-xs font-semibold text-[#006CE4] hover:underline cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          </div>

          {openFilters && (
            <div className="p-4 space-y-5">
              {/* Guests Capacity Filter */}
              <div className="pb-4 border-b border-[#E7E7E7]">
                <div className="flex justify-between items-center mb-2">
                  <p className="font-bold text-[#1A1A1A] text-xs uppercase tracking-wide">Số lượng khách</p>
                  {guestsFilter && (
                    <button
                      type="button"
                      onClick={() => setGuestsFilter('')}
                      className="text-[11px] text-[#006CE4] hover:underline cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: "1+ khách", value: 1 },
                    { label: "2+ khách", value: 2 },
                    { label: "3+ khách", value: 3 },
                    { label: "4+ khách", value: 4 },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setGuestsFilter(prev => prev === item.value ? '' : item.value)}
                      className={`py-1.5 text-xs font-semibold rounded-[4px] border transition cursor-pointer text-center ${
                        guestsFilter === item.value
                          ? "bg-[#006CE4] text-white border-[#006CE4]"
                          : "bg-white text-[#1A1A1A] border-[#E7E7E7] hover:bg-[#F0F6FF] hover:border-[#006CE4]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Room Types */}
              <div className="pb-4 border-b border-[#E7E7E7]">
                <p className="font-bold text-[#1A1A1A] mb-2 text-xs uppercase tracking-wide">Loại phòng</p>
                <div className="space-y-0.5">
                  {roomTypes.map((type, index) => (
                    <CheckBox
                      key={index}
                      label={type.label}
                      selected={selectedFilters.roomType.includes(type.value)}
                      onChange={(checked) => handleFilterChange(checked, type.value, 'roomType')}
                    />
                  ))}
                </div>
              </div>

              {/* Dynamic Horizontal Price Range Slider */}
              <div className="pb-4 border-b border-[#E7E7E7]">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-[#1A1A1A] text-xs uppercase tracking-wide">
                    Ngân sách / đêm
                  </p>
                </div>
                <span className="inline-block text-xs font-bold text-[#003B95] bg-[#F0F6FF] px-2.5 py-1 rounded-[4px] border border-[#CBE0FF] mb-2">
                  {minPrice === MIN_PRICE_LIMIT && maxPrice === null
                    ? `Tất cả mức giá`
                    : maxPrice === null
                    ? `≥ ${Number(minPrice).toLocaleString('vi-VN')} ${currency}`
                    : `${Number(minPrice).toLocaleString('vi-VN')} - ${Number(maxPrice).toLocaleString('vi-VN')} ${currency}`}
                </span>

                <div className="my-2">
                  <input
                    type="range"
                    min={MIN_PRICE_LIMIT}
                    max={dynamicMaxPrice}
                    step="50000"
                    value={Math.min(effectiveMaxPrice, dynamicMaxPrice)}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMaxPrice(val >= dynamicMaxPrice ? null : val);
                      if (minPrice > val) setMinPrice(MIN_PRICE_LIMIT);
                    }}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#006CE4]"
                    style={{
                      background: `linear-gradient(to right, #006CE4 ${Math.min(100, Math.max(0, ((Math.min(effectiveMaxPrice, dynamicMaxPrice) - MIN_PRICE_LIMIT) / Math.max(1, dynamicMaxPrice - MIN_PRICE_LIMIT)) * 100))}%, #e5e7eb ${Math.min(100, Math.max(0, ((Math.min(effectiveMaxPrice, dynamicMaxPrice) - MIN_PRICE_LIMIT) / Math.max(1, dynamicMaxPrice - MIN_PRICE_LIMIT)) * 100))}%)`
                    }}
                  />
                  <div className="flex justify-between items-center text-[11px] text-[#595959] mt-1">
                    <span>0 {currency}</span>
                    <span>{Number(dynamicMaxPrice).toLocaleString('vi-VN')} {currency}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {[
                    { label: "Tất cả", min: MIN_PRICE_LIMIT, max: null },
                    { label: "≤ 300k", min: MIN_PRICE_LIMIT, max: 300000 },
                    { label: "≤ 500k", min: MIN_PRICE_LIMIT, max: 500000 },
                    { label: "≤ 1tr", min: MIN_PRICE_LIMIT, max: 1000000 },
                    { label: "> 1tr", min: 1000000, max: null },
                  ].map((preset, idx) => {
                    const isSelected = minPrice === preset.min && maxPrice === preset.max;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setMinPrice(preset.min);
                          setMaxPrice(preset.max);
                        }}
                        className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition cursor-pointer ${
                          isSelected
                            ? "bg-[#006CE4] text-white"
                            : "bg-[#F5F5F5] text-[#1A1A1A] hover:bg-[#E7E7E7]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amenities */}
              <div className="pb-4 border-b border-[#E7E7E7]">
                <p className="font-bold text-[#1A1A1A] mb-2 text-xs uppercase tracking-wide">Tiện nghi</p>
                <div className="space-y-0.5 max-h-44 overflow-y-auto">
                  {amenityList.map((amenity, index) => (
                    <CheckBox
                      key={index}
                      label={amenity}
                      selected={selectedFilters.amenities.includes(amenity)}
                      onChange={(checked) => handleFilterChange(checked, amenity, 'amenities')}
                    />
                  ))}
                </div>
              </div>

              {/* Sort */}
              <div>
                <p className="font-bold text-[#1A1A1A] mb-2 text-xs uppercase tracking-wide">Sắp xếp theo</p>
                <div className="space-y-0.5">
                  {sortOptions.map((option, index) => (
                    <RadioButton
                      key={index}
                      label={option.label}
                      selected={selectedSort === option.value}
                      onChange={() => handleSortChange(option.value)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Property Results Column */}
        <div className="flex-1 min-w-0 w-full">
          {/* Quick Filter Chips Bar */}
          <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
            {[
              { label: `Tất cả`, min: MIN_PRICE_LIMIT, max: null },
              { label: `≤ 300.000 ${currency}`, min: 0, max: 300000 },
              { label: `300k – 500k`, min: 300000, max: 500000 },
              { label: `500k – 1 triệu`, min: 500000, max: 1000000 },
              { label: `Trên 1 triệu`, min: 1000000, max: null },
            ].map((chip, idx) => {
              const isSelected = minPrice === chip.min && maxPrice === chip.max;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setMinPrice(chip.min);
                    setMaxPrice(chip.max);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                    isSelected
                      ? "border-[#006CE4] bg-[#F0F6FF] text-[#006CE4]"
                      : "bg-white border-[#E7E7E7] text-[#1A1A1A] hover:bg-[#F5F5F5]"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 border ${
                onlyFavorites
                  ? "bg-[#D4111E] border-[#D4111E] text-white"
                  : "bg-white border-[#E7E7E7] text-[#1A1A1A] hover:border-[#D4111E] hover:text-[#D4111E]"
              }`}
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              <span>Đã lưu ({favoriteRoomIds.length})</span>
            </button>
          </div>

          {filteredRooms.length === 0 ? (
            <div className="bg-white rounded-[8px] p-12 text-center border border-[#E7E7E7]">
              <h3 className="text-lg font-bold text-[#1A1A1A] mb-2">Không tìm thấy phòng phù hợp</h3>
              <p className="text-sm text-[#595959] mb-5">
                Hãy thử thay đổi ngày nhận/trả phòng hoặc đặt lại bộ lọc tìm kiếm.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-5 py-2.5 bg-[#006CE4] hover:bg-[#0057B8] text-white rounded-[4px] text-sm font-semibold cursor-pointer"
              >
                Xóa tất cả bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {paginatedRooms.map((room) => {
                  const roomId = room.id || room._id;
                  const hasReviews = room.reviewCount > 0 && Number(room.averageRating) > 0;
                  const avgNum = hasReviews ? Number(room.averageRating) : 0;
                  const displayPrice = Number(room.effectivePricePerNight ?? room.pricePerNight);

                  return (
                    <div
                      key={roomId}
                      className="group bg-white rounded-[8px] border border-[#E7E7E7] p-4 hover:shadow-[0_4px_16px_rgba(0,0,0,0.09)] transition-shadow flex flex-col md:flex-row gap-4"
                    >
                      {/* Left Property Image */}
                      <div className="relative w-full md:w-[220px] h-[200px] rounded-[8px] overflow-hidden shrink-0 bg-[#F5F5F5]">
                        <img
                          onClick={() => handleViewRoomDetails(roomId)}
                          src={room.images?.[0] || assets.roomImg1}
                          alt={room.hotel?.name || "ManhVHomestay"}
                          className="w-full h-full object-cover cursor-pointer transition-transform duration-300 group-hover:scale-105"
                        />
                        <button
                          type="button"
                          onClick={(e) => toggleFavoriteRoom(roomId, e)}
                          title={isFavoriteRoom(roomId) ? "Bỏ lưu yêu thích" : "Lưu vào yêu thích"}
                          className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/95 hover:bg-white rounded-full flex items-center justify-center shadow-md transition cursor-pointer"
                        >
                          <svg
                            className={`w-4 h-4 ${
                              isFavoriteRoom(roomId)
                                ? "text-[#D4111E] fill-[#D4111E]"
                                : "text-[#1A1A1A] hover:text-[#D4111E]"
                            }`}
                            fill={isFavoriteRoom(roomId) ? "currentColor" : "none"}
                            stroke="currentColor"
                            strokeWidth={2}
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        </button>
                        <span className="absolute bottom-2 left-2 bg-[#003B95]/90 text-white text-[11px] font-semibold px-2 py-0.5 rounded-[4px]">
                          {room.roomType}
                        </span>
                      </div>

                      {/* Center Property Info */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="bg-[#003B95] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-[3px]">
                              Genius
                            </span>
                            <span className="text-xs font-medium text-[#595959]">
                              Chủ nhà: {room.hotel?.owner?.username || "Đối tác ManhVHomestay"}
                            </span>
                          </div>

                          <h2
                            onClick={() => handleViewRoomDetails(roomId)}
                            className="text-lg sm:text-xl font-bold text-[#006CE4] hover:text-[#003B95] cursor-pointer leading-snug"
                          >
                            {room.hotel?.name || "ManhVHomestay"}
                          </h2>

                          <p className="text-xs text-[#006CE4] underline mt-0.5 truncate">
                            {room.hotel?.city || "Việt Nam"} · {room.hotel?.address}
                          </p>

                          <div className="mt-2.5 pl-2.5 border-l-2 border-[#E7E7E7] space-y-1">
                            <p className="text-xs font-bold text-[#1A1A1A]">
                              {room.roomType} · Tối đa {room.maxGuests || 2} khách
                            </p>
                            <p className="text-xs font-semibold text-[#008234]">
                              ✓ Miễn phí hủy trước ngày nhận phòng
                            </p>
                            <p className="text-xs text-[#008234]">
                              ✓ Hỗ trợ thanh toán VNPay an toàn hoặc trả tại chỗ nghỉ
                            </p>
                          </div>
                        </div>

                        {/* Amenities */}
                        <div className="flex items-center gap-1.5 flex-wrap mt-3">
                          {room.amenities &&
                            (Array.isArray(room.amenities) ? room.amenities : []).slice(0, 4).map((item, amenityIndex) => (
                              <span
                                key={amenityIndex}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] border border-[#E7E7E7] text-[11px] font-medium text-[#1A1A1A]"
                              >
                                {facilityIcons[item] && <img src={facilityIcons[item]} alt={item} className="w-3.5 h-3.5" />}
                                {item}
                              </span>
                            ))}
                        </div>
                      </div>

                      {/* Right Rating + Price + CTA Column (Booking.com hallmark) */}
                      <div className="md:w-[195px] shrink-0 md:border-l md:border-[#F0F0F0] md:pl-4 flex flex-row md:flex-col justify-between items-center md:items-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-[#F0F0F0]">
                        {/* Rating Score Badge */}
                        <div className="flex items-center gap-2">
                          {hasReviews ? (
                            <>
                              <div className="text-left md:text-right">
                                <p className="text-sm font-bold text-[#1A1A1A] leading-tight">
                                  {getScoreLabel(avgNum)}
                                </p>
                                <p className="text-[11px] text-[#595959]">
                                  {room.reviewCount} đánh giá
                                </p>
                              </div>
                              <span className="w-8 h-8 bg-[#003B95] text-white text-sm font-bold flex items-center justify-center rounded-t-[6px] rounded-br-[6px] rounded-bl-none shrink-0">
                                {avgNum.toFixed(1)}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-semibold text-[#008234] bg-[#E8F5EC] px-2.5 py-1 rounded-[4px]">
                              Mới trên ManhVHomestay
                            </span>
                          )}
                        </div>

                        {/* Price & Button */}
                        <div className="text-right">
                          <p className="text-[11px] text-[#595959]">
                            {room.stayNights > 0 ? `${room.stayNights} đêm, giá TB` : `1 đêm, tối đa ${room.maxGuests || 2} khách`}
                          </p>
                          <p className="text-xl font-extrabold text-[#1A1A1A] leading-tight mt-0.5">
                            {displayPrice.toLocaleString('vi-VN')} {currency}
                          </p>
                          {room.stayNights > 0 && Number(room.effectivePricePerNight) !== Number(room.pricePerNight) && (
                            <p className="text-[11px] text-[#008234] font-medium mt-0.5">
                              Tổng {room.stayNights} đêm: {Number(room.stayTotalPrice).toLocaleString('vi-VN')} {currency}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => handleViewRoomDetails(roomId)}
                            className="mt-2.5 w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#006CE4] hover:bg-[#0057B8] text-white font-semibold rounded-[4px] text-sm transition cursor-pointer"
                          >
                            <span>Xem chỗ trống</span>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredRooms.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AllRooms;
