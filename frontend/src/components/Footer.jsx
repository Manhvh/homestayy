import React from 'react'
import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

const Footer = () => {
  return (
    <footer className="bg-[#F5F5F5] border-t border-[#E7E7E7] text-[#595959]">
      {/* Main Columns */}
      <div className="max-w-[1140px] mx-auto px-4 pt-10 pb-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 text-sm">
          {/* Column 1: Support */}
          <div>
            <h3 className="font-bold text-[#1A1A1A] mb-3">Hỗ trợ</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link to="/help-center" className="hover:text-[#006CE4] hover:underline">Trung tâm trợ giúp</Link></li>
              <li><Link to="/cancellation-policy" className="hover:text-[#006CE4] hover:underline">Quy định hủy phòng</Link></li>
              <li><Link to="/contact" className="hover:text-[#006CE4] hover:underline">Liên hệ hỗ trợ 24/7</Link></li>
              <li><Link to="/community-guidelines" className="hover:text-[#006CE4] hover:underline">Tiêu chuẩn cộng đồng</Link></li>
            </ul>
          </div>

          {/* Column 2: Discover */}
          <div>
            <h3 className="font-bold text-[#1A1A1A] mb-3">Khám phá</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link to="/rooms" className="hover:text-[#006CE4] hover:underline">Tất cả Homestay & Phòng</Link></li>
              <li><Link to="/rooms?destination=%C4%90%C3%A0%20L%E1%BA%A1t" className="hover:text-[#006CE4] hover:underline">Homestay Đà Lạt</Link></li>
              <li><Link to="/rooms?destination=Ph%C3%BA%20Qu%E1%BB%91c" className="hover:text-[#006CE4] hover:underline">Nghỉ dưỡng Phú Quốc</Link></li>
              <li><Link to="/experience" className="hover:text-[#006CE4] hover:underline">Trải nghiệm bản địa</Link></li>
              <li><Link to="/blog" className="hover:text-[#006CE4] hover:underline">Cẩm nang du lịch</Link></li>
            </ul>
          </div>

          {/* Column 3: Terms & Privacy */}
          <div>
            <h3 className="font-bold text-[#1A1A1A] mb-3">Điều khoản & bảo mật</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link to="/privacy-policy" className="hover:text-[#006CE4] hover:underline">Chính sách bảo mật</Link></li>
              <li><Link to="/cancellation-policy" className="hover:text-[#006CE4] hover:underline">Điều khoản hoàn tiền VNPay</Link></li>
              <li><Link to="/community-guidelines" className="hover:text-[#006CE4] hover:underline">Quy tắc đánh giá xác thực</Link></li>
            </ul>
          </div>

          {/* Column 4: Partners */}
          <div>
            <h3 className="font-bold text-[#1A1A1A] mb-3">Dành cho đối tác</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link to="/host-partners" className="hover:text-[#006CE4] hover:underline">Đăng ký Homestay</Link></li>
              <li><Link to="/owner-dashboard" className="hover:text-[#006CE4] hover:underline">Đăng nhập Kênh Chủ nhà</Link></li>
              <li><Link to="/help-center" className="hover:text-[#006CE4] hover:underline">Trợ giúp đối tác</Link></li>
            </ul>
          </div>

          {/* Column 5: About */}
          <div className="col-span-2 sm:col-span-1">
            <h3 className="font-bold text-[#1A1A1A] mb-3">Về ManhVHomestay</h3>
            <ul className="space-y-2 text-[13px]">
              <li><Link to="/about" className="hover:text-[#006CE4] hover:underline">Về chúng tôi</Link></li>
              <li><Link to="/contact" className="hover:text-[#006CE4] hover:underline">Hợp tác truyền thông</Link></li>
              <li><Link to="/my-bookings" className="hover:text-[#006CE4] hover:underline">Tra cứu đơn đặt phòng</Link>
              </li>
              <li>
                <Link to="/" onClick={() => window.scrollTo(0, 0)} aria-label="ManhVHomestay">
                  <BrandLogo variant="dark"/>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-5 text-center text-xs text-[#595959] space-y-1">
          <p>
            ManhVHomestay © {new Date().getFullYear()} — Nền tảng đặt phòng Homestay & nghỉ dưỡng trực tuyến
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
