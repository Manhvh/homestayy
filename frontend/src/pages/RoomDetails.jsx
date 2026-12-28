import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { assets, facilityIcons, roomCommonData } from "../assets/assets";
import { useAppContext } from "../context/AppContext";
import Pagination from "../components/Pagination";
import HotelCard from "../components/HotelCard";
import BookingModal from "../components/BookingModal";
import {
  parseLocalDateOnly,
  formatLocalDateYMD,
  getLocalTodayYMD,
  applyBookingDraftToSearchParams,
  clearBookingDraftFromSearchParams,
} from "../utils/formatters";
import toast from "react-hot-toast";

const REVIEW_PAGE_SIZE = 10;

const RoomDetails = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { rooms, getToken, axios, navigate, user, currency, openLoginModal, searchDates, setSearchDates } = useAppContext();

  const initialCheckIn = searchParams.get("checkIn") || searchDates?.checkIn || "";
  const initialCheckOut = searchParams.get("checkOut") || searchDates?.checkOut || "";
  const initialGuests = Number(searchParams.get("guests") || searchDates?.guests || 1);

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mainImage, setMainImage] = useState(null);
  const [checkInDate, setCheckInDate] = useState(initialCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests);
  const [showBookingModal, setShowBookingModal] = useState(false);

  const prevRoomIdRef = useRef(id);
  const latestDraftSourceRef = useRef({ searchParams, searchDates });
  latestDraftSourceRef.current = { searchParams, searchDates };

  // Re-initialize booking draft only when switching to a different room route (/rooms/:id)
  useEffect(() => {
    if (prevRoomIdRef.current === id) return;
    prevRoomIdRef.current = id;
    const { searchParams: params, searchDates: saved } = latestDraftSourceRef.current;
    setShowBookingModal(false);
    setIsAvailable(false);
    setIsBooked(false);
    setCheckInDate(params.get("checkIn") || saved?.checkIn || "");
    setCheckOutDate(params.get("checkOut") || saved?.checkOut || "");
    setGuests(Math.max(1, Number(params.get("guests") || saved?.guests || 1)));
  }, [id]);

  // Clamp guests once room maxGuests loads
  useEffect(() => {
    if (room?.maxGuests) {
      setGuests((prev) => Math.min(Math.max(1, Number(prev) || 1), room.maxGuests));
    }
  }, [room?.maxGuests]);

  const handleSyncBookingDraft = useCallback(
    (patch) => {
      setSearchDates(patch);
      setSearchParams((prev) => applyBookingDraftToSearchParams(prev, patch), { replace: true });
    },
    [setSearchDates, setSearchParams]
  );

  const [isAvailable, setIsAvailable] = useState(false);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [isBooked, setIsBooked] = useState(false);
  const [bookedDates, setBookedDates] = useState([]);
  const [loadingBookedDates, setLoadingBookedDates] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Pay At Hotel");

  // Close modal helper: reset booking form state & draft URL params cleanly
  const closeModal = useCallback(() => {
    if (isLoading || isBooking) return;
    setShowBookingModal(false);
    setCheckInDate("");
    setCheckOutDate("");
    setGuests(1);
    setPaymentMethod("Pay At Hotel");
    setIsAvailable(false);
    setIsBooked(false);
    setSearchDates({ checkIn: "", checkOut: "", guests: 1 });
    setSearchParams((prev) => clearBookingDraftFromSearchParams(prev), { replace: true });
  }, [isLoading, isBooking, setSearchDates, setSearchParams]);

  // Lock body scroll and listen for Escape key when modal is open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeModal();
      }
    };
    if (showBookingModal) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showBookingModal, closeModal]);

  // Calculate number of nights using local calendar dates (no UTC shift)
  const numberOfNights = useMemo(() => {
    const start = parseLocalDateOnly(checkInDate);
    const end = parseLocalDateOnly(checkOutDate);
    if (!start || !end || end <= start) return 0;
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
  }, [checkInDate, checkOutDate]);

  // Calculate estimated total & nightly breakdown taking into account seasonal pricing
  const nightlyBreakdown = useMemo(() => {
    if (!room || numberOfNights <= 0) return [];
    const list = [];
    const start = parseLocalDateOnly(checkInDate);
    if (!start) return [];
    for (let i = 0; i < numberOfNights; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const dateStr = formatLocalDateYMD(d);
      let nightRate = Number(room.pricePerNight) || 0;
      let seasonName = "Giá tiêu chuẩn";
      if (room.seasonalPricing && Array.isArray(room.seasonalPricing)) {
        for (const s of room.seasonalPricing) {
          const sStart = formatLocalDateYMD(s.startDate);
          const sEnd = formatLocalDateYMD(s.endDate);
          if (sStart && sEnd && dateStr >= sStart && dateStr <= sEnd) {
            nightRate = Number(s.pricePerNight) || nightRate;
            seasonName = s.name || "Giá theo mùa";
            break;
          }
        }
      }
      list.push({ dateStr, nightRate, seasonName });
    }
    return list;
  }, [room, checkInDate, numberOfNights]);

  const estimatedTotal = useMemo(() => {
    return nightlyBreakdown.reduce((sum, item) => sum + item.nightRate, 0);
  }, [nightlyBreakdown]);

  // Similar rooms in the same city or homestay
  const similarRooms = useMemo(() => {
    if (!room || !Array.isArray(rooms)) return [];
    const currentId = String(room.id || room._id);
    const currentCity = (room.hotel?.city || "").toLowerCase();
    const sameCity = rooms.filter(
      (r) =>
        String(r.id || r._id) !== currentId &&
        (r.hotel?.city || "").toLowerCase() === currentCity
    );
    const others = rooms.filter(
      (r) =>
        String(r.id || r._id) !== currentId &&
        (r.hotel?.city || "").toLowerCase() !== currentCity
    );
    return [...sameCity, ...others].slice(0, 4);
  }, [room, rooms]);

  // Review states
  const [reviews, setReviews] = useState([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Fetch reviews for this hotel
  const fetchReviews = useCallback(async (hotelId) => {
    if (!hotelId) return;
    try {
      const { data } = await axios.get(`/api/reviews/hotel/${hotelId}`);
      if (data.success) {
        setReviews(data.reviews || []);
        setTotalReviews(data.totalReviews || 0);
        setAverageRating(data.averageRating || 0);
      }
    } catch (error) {
      console.log("Fetch reviews error:", error.message);
    }
  }, [axios]);

  // Fetch booked date ranges for this room
  const fetchBookedDates = useCallback(async (roomId) => {
    if (!roomId) return;
    try {
      setLoadingBookedDates(true);
      const { data } = await axios.get(`/api/bookings/room/${roomId}/booked-dates`);
      if (data.success) {
        setBookedDates(data.bookedDates || []);
      }
    } catch (error) {
      console.log("Fetch booked dates error:", error.message);
    } finally {
      setLoadingBookedDates(false);
    }
  }, [axios]);

  // Fetch room details: from rooms in context or directly from API (with auth token for owner/admin preview)
  const fetchRoomDetails = useCallback(async () => {
    try {
      setLoading(true);

      const found = rooms.find(
        (r) => String(r.id) === String(id) || String(r._id) === String(id)
      );

      if (found) {
        setRoom(found);
        setMainImage(found.images?.[0] || assets.roomImg1);
        const hotelId = found.hotel?.id || found.hotel?._id || found.hotelId;
        const rId = found.id || found._id || id;
        if (hotelId) fetchReviews(hotelId);
        if (rId) fetchBookedDates(rId);
        setLoading(false);
        return;
      }

      const token = await getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const { data } = await axios.get(`/api/rooms/${id}`, { headers });
      if (data.success && data.room) {
        setRoom(data.room);
        setMainImage(data.room.images?.[0] || assets.roomImg1);
        const hotelId = data.room.hotel?.id || data.room.hotel?._id || data.room.hotelId;
        const rId = data.room.id || data.room._id || id;
        if (hotelId) fetchReviews(hotelId);
        if (rId) fetchBookedDates(rId);
      } else {
        setRoom(null);
      }
    } catch (err) {
      console.error("Fetch room error:", err);
      setRoom(null);
    } finally {
      setLoading(false);
    }
  }, [id, rooms, axios, getToken, fetchReviews, fetchBookedDates]);

  useEffect(() => {
    if (id) {
      fetchRoomDetails();
    }
  }, [id, fetchRoomDetails]);

  // Check if the Room is Available
  const checkAvailability = async () => {
    if (isCheckingAvailability || isLoading || isBooking) return;
    try {
      setIsCheckingAvailability(true);

      if (!checkInDate || !checkOutDate) {
        toast.error("Vui lòng chọn cả ngày nhận và trả phòng.");
        setIsCheckingAvailability(false);
        return;
      }

      if (new Date(checkInDate) >= new Date(checkOutDate)) {
        toast.error("Ngày nhận phòng phải trước ngày trả phòng!");
        setIsCheckingAvailability(false);
        return;
      }

      const today = getLocalTodayYMD();
      if (checkInDate < today) {
        toast.error("Ngày nhận phòng không thể ở quá khứ!");
        setIsCheckingAvailability(false);
        return;
      }

      const roomId = room?.id || room?._id || id;
      const { data } = await axios.post("/api/bookings/check-availability", {
        room: roomId,
        checkInDate,
        checkOutDate,
      });

      if (data.success) {
        if (data.isAvailable) {
          setIsAvailable(true);
          toast.success("Phòng đang còn trống! Bạn có thể đặt ngay.");
        } else {
          setIsAvailable(false);
          toast.error("Phòng đã kín trong khoảng thời gian này. Vui lòng chọn ngày khác.");
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Lỗi kiểm tra lịch phòng");
    } finally {
      setIsCheckingAvailability(false);
    }
  };

  // Require user to be logged in before opening booking popup
  const handleOpenBookingModal = () => {
    if (isLoading || isBooking || isBooked) return;
    if (room?.hotel?.status && room.hotel.status !== "approved") {
      toast.error("Homestay này chưa được phê duyệt công khai nên tạm thời chưa thể đặt phòng.");
      return;
    }
    if (!user) {
      openLoginModal();
      return;
    }
    const rId = room?.id || room?._id || id;
    if (rId) fetchBookedDates(rId);
    setShowBookingModal(true);
  };

  // Submit Handler to book
  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (isLoading || isBooking || isBooked || isCheckingAvailability) return;

    try {
      if (!user) {
        toast.error("Vui lòng đăng nhập để tiến hành đặt phòng!");
        openLoginModal();
        setShowBookingModal(false);
        return;
      }

      if (!isAvailable) {
        return checkAvailability();
      }

      const maxAllowed = room?.maxGuests || 2;
      const guestCount = Math.max(1, Number(guests) || 1);
      if (guestCount > maxAllowed) {
        toast.error(`Phòng này chỉ phục vụ tối đa ${maxAllowed} người. Vui lòng chọn số lượng khách phù hợp.`);
        return;
      }

      setIsLoading(true);
      setIsBooking(true);

      const roomId = room?.id || room?._id || id;
      const token = await getToken();
      const { data } = await axios.post(
        "/api/bookings/book",
        {
          room: roomId,
          checkInDate,
          checkOutDate,
          guests: guestCount,
          paymentMethod,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (data.success) {
        setIsBooked(true);
        const createdBookingId = data.booking?.id || data.booking?._id;

        if (paymentMethod === "VNPay" && createdBookingId) {
          toast.success("Đã tạo đơn! Đang chuyển tới cổng thanh toán VNPay...");
          try {
            const paymentRes = await axios.post(
              "/api/payments/vnpay/create",
              { bookingId: createdBookingId },
              { headers: { Authorization: `Bearer ${token}` } }
            );
            if (paymentRes.data?.success && paymentRes.data?.paymentUrl) {
              window.location.href = paymentRes.data.paymentUrl;
              return;
            }
            toast.error(paymentRes.data?.message || "Không thể khởi tạo cổng thanh toán VNPay.");
          } catch (payErr) {
            toast.error(payErr.response?.data?.message || "Lỗi kết nối VNPay. Bạn có thể thanh toán lại tại Lịch sử đặt phòng.");
          }
          setShowBookingModal(false);
          setIsLoading(false);
          setIsBooking(false);
          navigate("/my-bookings");
          window.scrollTo(0, 0);
          return;
        }

        toast.success(data.message || "Đặt phòng thành công!");
        setTimeout(() => {
          setShowBookingModal(false);
          setIsLoading(false);
          setIsBooking(false);
          navigate("/my-bookings");
          window.scrollTo(0, 0);
        }, 1200);
      } else {
        setIsLoading(false);
        setIsBooking(false);
        setIsBooked(false);
        toast.error(data.message);
      }
    } catch (error) {
      setIsLoading(false);
      setIsBooking(false);
      setIsBooked(false);
      toast.error(error.response?.data?.message || error.message || "Không thể tạo đơn đặt phòng");
    }
  };

  // Submit review
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Vui lòng đăng nhập để gửi đánh giá!");
      return;
    }
    if (!userComment.trim()) {
      toast.error("Vui lòng nhập nội dung đánh giá.");
      return;
    }

    try {
      setIsSubmittingReview(true);
      const token = await getToken();
      const hotelId = room.hotel?.id || room.hotel?._id || room.hotelId;
      const roomId = room.id || room._id || id;

      const { data } = await axios.post(
        "/api/reviews",
        {
          hotelId,
          roomId,
          rating: userRating,
          comment: userComment,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (data.success) {
        toast.success("Cảm ơn bạn đã gửi đánh giá!");
        setUserComment("");
        setUserRating(5);
        fetchReviews(hotelId);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Lỗi gửi đánh giá");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Delete review (allowed only for review author or Admin)
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa đánh giá này không?")) return;
    try {
      const token = await getToken();
      const { data } = await axios.delete(`/api/reviews/${reviewId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        toast.success(data.message);
        const hotelId = room?.hotel?.id || room?.hotel?._id || room?.hotelId;
        if (hotelId) fetchReviews(hotelId);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Không thể xóa đánh giá");
    }
  };

  if (loading) {
    return (
      <div className="py-40 px-4 max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 font-medium text-sm">Đang tải thông tin phòng nghỉ...</p>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="py-40 px-4 max-w-md mx-auto text-center min-h-[60vh] flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Không tìm thấy phòng nghỉ</h2>
        <p className="text-gray-500 mb-6 text-sm">
          Phòng nghỉ bạn đang tìm kiếm không tồn tại hoặc đã ngừng nhận khách.
        </p>
        <button
          onClick={() => navigate("/rooms")}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition shadow-md"
        >
          Khám phá danh sách phòng khác
        </button>
      </div>
    );
  }

  const hotelInfo = room.hotel || {};
  const isHotelApproved = !hotelInfo.status || hotelInfo.status === "approved";
  const roomImages = Array.isArray(room.images) && room.images.length > 0 ? room.images : [assets.roomImg1];
  const activeImage = mainImage || roomImages[0] || assets.roomImg1;

  return (
    <div className="py-8 md:py-10 px-4 max-w-[1140px] mx-auto">
      {/* Owner / Admin Preview Notice if Homestay is Pending or Rejected */}
      {!isHotelApproved && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs sm:text-sm font-medium">
          ⚠️ <strong>Chế độ xem trước ({hotelInfo.status === "pending" ? "Chờ phê duyệt" : "Bị từ chối"}):</strong>{" "}
          Homestay này hiện chưa hiển thị công khai và tạm khóa đặt phòng cho đến khi được Quản trị viên phê duyệt.
        </div>
      )}

      {/* Room Details Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">
              {hotelInfo.name || "Homestay"}
            </h1>
            <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] text-xs font-bold bg-[#003B95] text-white whitespace-nowrap">
              Genius
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] text-xs font-semibold bg-[#F0F6FF] text-[#003B95] border border-[#CBE0FF] whitespace-nowrap">
              {room.roomType}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] text-xs font-semibold bg-[#F5F5F5] text-[#1A1A1A] border border-[#E7E7E7] whitespace-nowrap">
              Tối đa {room.maxGuests || 2} người
            </span>
          </div>
          {/* Room Address */}
          <div className="flex items-center gap-1.5 text-gray-500 mt-2 text-sm">
            <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>
              {hotelInfo.address || "Việt Nam"}{hotelInfo.city ? `, ${hotelInfo.city}` : ""}
            </span>
          </div>
        </div>

        {/* Homestay Verification Status Badge */}
        <div className="flex items-center gap-2.5 self-start lg:self-center bg-white border border-gray-200 rounded-2xl p-2 sm:px-3.5 sm:py-2.5 shadow-xs">
          {isHotelApproved ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold whitespace-nowrap">
              <svg className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Đã xác minh</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-xs font-semibold whitespace-nowrap">
              <span>{hotelInfo.status === "rejected" ? "Bị từ chối" : "Chờ phê duyệt"}</span>
            </div>
          )}
        </div>
      </div>

      {/* Room Images Gallery */}
      <div className="flex flex-col lg:flex-row mt-6 gap-6">
        <div className="lg:w-2/3 w-full">
          <img
            src={activeImage}
            alt="Room Main"
            className="w-full h-96 lg:h-[460px] rounded-2xl shadow-lg object-cover"
          />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:w-1/3 w-full">
          {roomImages.map((image, index) => (
            <img
              onClick={() => setMainImage(image)}
              key={index}
              src={image}
              alt={`Room thumbnail ${index + 1}`}
              className={`w-full h-44 lg:h-[220px] rounded-xl shadow-sm object-cover cursor-pointer transition-all duration-200 ${
                activeImage === image ? "ring-4 ring-blue-600 scale-[1.02]" : "hover:opacity-90"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Room highlights & Pricing */}
      <div className="flex flex-col md:flex-row md:justify-between items-start mt-10 gap-6 border-b border-gray-200 pb-8">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Tiện nghi & Dịch vụ nổi bật
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            {room.amenities &&
              (Array.isArray(room.amenities) ? room.amenities : []).map((item, index) => (
                <div key={index} className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-100 text-gray-700">
                  {facilityIcons[item] && <img src={facilityIcons[item]} alt={item} className="w-5 h-5" />}
                  <span className="text-sm font-medium">{item}</span>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-[#F0F6FF] border border-[#CBE0FF] p-6 rounded-[8px] md:min-w-[310px] w-full md:w-auto shadow-xs">
          <p className="text-xs text-[#003B95] uppercase font-bold mb-1">Giá tiêu chuẩn</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold text-[#1A1A1A]">
              {Number(room.pricePerNight).toLocaleString("vi-VN")} {currency}
            </span>
            <span className="text-[#595959] text-sm">/ đêm</span>
          </div>

          {/* Seasonal pricing info if available */}
          {room.seasonalPricing && room.seasonalPricing.length > 0 && (
            <div className="mt-4 pt-3 border-t border-[#CBE0FF] text-xs">
              <p className="font-bold text-[#003B95] mb-1">Bảng giá theo mùa / dịp lễ:</p>
              {room.seasonalPricing.map((s, idx) => (
                <div key={idx} className="flex justify-between text-[#1A1A1A] py-0.5">
                  <span>{s.name}:</span>
                  <strong className="text-[#003B95]">
                    {Number(s.pricePerNight).toLocaleString("vi-VN")} {currency} / đêm
                  </strong>
                </div>
              ))}
            </div>
          )}

          {/* Primary CTA button to open booking popup */}
          <button
            type="button"
            onClick={handleOpenBookingModal}
            disabled={isLoading || isBooking || isBooked || !isHotelApproved}
            className="w-full mt-5 px-5 py-3.5 bg-[#006CE4] hover:bg-[#0057B8] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-[4px] shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer text-sm"
          >
            <span>
              {!isHotelApproved
                ? "Homestay chưa được phê duyệt"
                : isLoading
                ? "Đang xử lý đặt phòng..."
                : user
                ? "Đặt phòng"
                : "Đăng nhập để đặt phòng"}
            </span>
          </button>
          {!user && (
            <p className="text-[11px] text-amber-700 bg-amber-50/80 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2.5 text-center flex items-center justify-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span>Vui lòng đăng nhập để đặt phòng này</span>
            </p>
          )}
        </div>
      </div>

      {/* About Homestay & Local Experience */}
      <div className="mt-10 p-6 md:p-8 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xl font-bold text-gray-900">
            Giới thiệu về {hotelInfo.name || "Homestay"} & Không gian lưu trú
          </h3>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
            Trải nghiệm văn hóa bản địa
          </span>
        </div>
        <p className="text-sm md:text-base text-gray-600 leading-relaxed">
          {hotelInfo.description ||
            `${hotelInfo.name || "Homestay"} mang đến không gian lưu trú ấm cúng, gần gũi với thiên nhiên và văn hóa địa phương tại ${
              hotelInfo.city || "Việt Nam"
            }. Chủ nhà luôn sẵn sàng đón tiếp, chia sẻ kinh nghiệm du lịch, ẩm thực bản địa và hỗ trợ bạn suốt hành trình nghỉ dưỡng.`}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
            <p className="text-xs font-bold text-gray-800">Chủ nhà đón tiếp tận tình</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Hỗ trợ nhận phòng linh hoạt và tư vấn lịch trình tham quan địa phương.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
            <p className="text-xs font-bold text-gray-800">Không gian sống thực tế</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Phòng ốc sạch sẽ, đầy đủ tiện nghi sinh hoạt như tại chính ngôi nhà của bạn.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
            <p className="text-xs font-bold text-gray-800">Vị trí thuận tiện khám phá</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Dễ dàng di chuyển tới các điểm tham quan, ẩm thực đặc sản tại {hotelInfo.city || "khu vực"}.
            </p>
          </div>
        </div>
      </div>

      {/* Common specifications */}
      <div className="mt-10 space-y-4">
        <h3 className="text-xl font-bold text-gray-800">Quy định & Tiêu chuẩn</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roomCommonData.map((spec, index) => (
            <div key={index} className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100">
              <img src={spec.icon} alt={spec.title} className="w-6 h-6 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-800">{spec.title}</p>
                <p className="text-sm text-gray-500">{spec.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hosted By */}
      <div className="my-10 p-6 md:p-8 bg-gradient-to-br from-gray-50 via-white to-blue-50/40 border border-gray-200 rounded-2xl shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="relative flex-shrink-0">
              <img
                src={hotelInfo.owner?.image || assets.userIcon}
                alt="Host"
                className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
              />
              <span
                className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold border-2 border-white"
                title="Chủ nhà đã xác minh"
              >
                ✓
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-bold text-gray-900">
                  Chủ nhà: {hotelInfo.owner?.username || "Chủ nhà ManhVHomestay"}
                </p>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                  Chủ nhà xác thực
                </span>
              </div>
              <p className="text-sm text-gray-600 font-medium mt-0.5">
                Đơn vị quản lý: {hotelInfo.name || "Homestay"} • {hotelInfo.city || "Việt Nam"}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-2">
                {totalReviews > 0 ? (
                  <>
                    <span>
                      Tỷ lệ phản hồi đánh giá:{" "}
                      <strong className="text-gray-800">
                        {Math.round(
                          (reviews.filter((r) => Boolean(r.ownerReply)).length / totalReviews) * 100
                        )}
                        %
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Đánh giá trung bình:{" "}
                      <strong className="text-amber-600">★ {averageRating} / 5</strong> ({totalReviews} lượt)
                    </span>
                  </>
                ) : (
                  <span>Chủ nhà mới tham gia hệ thống ManhVHomestay</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hotelInfo.contact && (
              <a
                href={`tel:${hotelInfo.contact}`}
                className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                Gọi chủ nhà: {hotelInfo.contact}
              </a>
            )}
            {hotelInfo.owner?.email && (
              <a
                href={`mailto:${hotelInfo.owner.email}`}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition cursor-pointer"
              >
                Gửi Email liên hệ
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Reviews and Ratings Section */}
      <div className="mt-14 pt-10 border-t border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Đánh giá từ khách hàng ({totalReviews})
            </h2>
            <div className="flex items-center gap-2 mt-1">
              {totalReviews > 0 ? (
                <>
                  <span className="text-2xl font-extrabold text-amber-500">
                    ★ {averageRating}
                  </span>
                  <span className="text-gray-500 text-sm">trên 5 sao</span>
                </>
              ) : (
                <span className="text-sm font-medium text-gray-500">
                  Chưa có đánh giá nào từ khách lưu trú
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Form to submit review */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm mb-10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-bold text-gray-800">Viết đánh giá của bạn</h3>
            <span className="text-[11px] text-gray-500">
              * Chỉ dành cho khách hàng có đơn đặt phòng đã được xác nhận
            </span>
          </div>
          {user ? (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="text-sm text-gray-600 block mb-1">Chọn số sao đánh giá:</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setUserRating(star)}
                      className={`text-2xl cursor-pointer transition-transform hover:scale-125 ${
                        star <= userRating ? "text-amber-400" : "text-gray-300"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="text-sm font-semibold text-gray-700 ml-2">{userRating} / 5 sao</span>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-600 block mb-1">Cảm nhận của bạn về homestay:</label>
                <textarea
                  rows="3"
                  value={userComment}
                  onChange={(e) => setUserComment(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm của bạn về phòng ốc, dịch vụ, tiện nghi và chủ nhà..."
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmittingReview ? "Đang gửi..." : "Gửi đánh giá"}
              </button>
            </form>
          ) : (
            <p className="text-sm text-gray-500">
              Vui lòng đăng nhập để có thể để lại đánh giá cho homestay này.
            </p>
          )}
        </div>

        {/* Review List */}
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="p-8 text-center bg-gray-50 rounded-xl text-gray-500 text-sm">
              Chưa có đánh giá nào cho homestay này. Hãy là người đầu tiên trải nghiệm và để lại đánh giá!
            </div>
          ) : (
            <>
              {reviews
                .slice((reviewPage - 1) * REVIEW_PAGE_SIZE, reviewPage * REVIEW_PAGE_SIZE)
                .map((rev) => {
                  const revId = rev._id || rev.id;
                  // Only review author or Admin can delete reviews (owners can reply instead)
                  const canDelete =
                    user &&
                    (String(user.id) === String(rev.userId) || user.role === "admin");

                  return (
                    <div key={revId} className="p-5 bg-white border border-gray-200 rounded-xl shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={rev.user?.image || assets.userIcon}
                            alt="User"
                            className="w-10 h-10 rounded-full object-cover border border-gray-200"
                          />
                          <div>
                            <p className="font-semibold text-sm text-gray-800">{rev.user?.username || "Khách hàng"}</p>
                            <p className="text-xs text-gray-400">{new Date(rev.createdAt).toLocaleDateString("vi-VN")}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center text-amber-400">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className={i < rev.rating ? "text-amber-400" : "text-gray-300"}>
                                ★
                              </span>
                            ))}
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(revId)}
                              className="text-xs text-red-600 hover:text-red-800 border border-red-200 hover:bg-red-50 px-2.5 py-1 rounded-lg font-medium transition cursor-pointer"
                            >
                              Xóa
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 mt-2 leading-relaxed">{rev.comment}</p>

                      {/* Owner Reply */}
                      {rev.ownerReply && (
                        <div className="mt-3 ml-2 sm:ml-6 p-3.5 bg-blue-50/70 border-l-4 border-blue-500 rounded-r-xl text-xs space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-blue-900">
                              Phản hồi từ Chủ nhà ({hotelInfo.name || "Homestay"})
                            </span>
                            {rev.repliedAt && (
                              <span className="text-[11px] text-gray-500">
                                {new Date(rev.repliedAt).toLocaleDateString("vi-VN")}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{rev.ownerReply}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              <Pagination
                currentPage={reviewPage}
                totalItems={reviews.length}
                pageSize={REVIEW_PAGE_SIZE}
                onPageChange={setReviewPage}
              />
            </>
          )}
        </div>
      </div>

      {/* Similar Homestays Section */}
      {similarRooms.length > 0 && (
        <div className="mt-16 pt-10 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Các Phòng Tương Tự Có Thể Bạn Sẽ Thích
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Gợi ý các lựa chọn lưu trú khác tại {hotelInfo.city || "cùng khu vực"} và hệ thống ManhVHomestay
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigate("/rooms");
                window.scrollTo(0, 0);
              }}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Xem tất cả phòng →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similarRooms.map((item) => (
              <HotelCard key={item.id || item._id} room={item} />
            ))}
          </div>
        </div>
      )}

      {/* Mobile Sticky CTA Bar */}
      <div className="fixed md:hidden bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 p-3 px-4 z-40 flex items-center justify-between shadow-2xl">
        <div>
          <p className="text-xs text-gray-500">Giá phòng</p>
          <p className="text-base font-bold text-gray-900">
            {Number(room.pricePerNight).toLocaleString("vi-VN")} {currency}
            <span className="text-xs font-normal text-gray-500">/đêm</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenBookingModal}
          disabled={isLoading || isBooking || isBooked || !isHotelApproved}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-xl text-sm shadow flex items-center gap-1.5 cursor-pointer"
        >
          <span>
            {!isHotelApproved
              ? "Chưa phê duyệt"
              : isLoading
              ? "Đang xử lý..."
              : user
              ? "Đặt phòng"
              : "Đăng nhập để đặt"}
          </span>
        </button>
      </div>

      {/* Booking & Availability Popup Modal */}
      <BookingModal
        isOpen={showBookingModal}
        onClose={closeModal}
        room={room}
        hotelInfo={hotelInfo}
        user={user}
        currency={currency}
        openLoginModal={openLoginModal}
        checkInDate={checkInDate}
        setCheckInDate={setCheckInDate}
        checkOutDate={checkOutDate}
        setCheckOutDate={setCheckOutDate}
        guests={guests}
        setGuests={setGuests}
        setSearchDates={handleSyncBookingDraft}
        bookedDates={bookedDates}
        loadingBookedDates={loadingBookedDates}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        isAvailable={isAvailable}
        setIsAvailable={setIsAvailable}
        isCheckingAvailability={isCheckingAvailability}
        isLoading={isLoading}
        isBooking={isBooking}
        isBooked={isBooked}
        numberOfNights={numberOfNights}
        nightlyBreakdown={nightlyBreakdown}
        estimatedTotal={estimatedTotal}
        onSubmitHandler={onSubmitHandler}
      />
    </div>
  );
};

export default RoomDetails;
