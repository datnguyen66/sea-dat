# ⚓ Đi Biển – app xem cách bờ bao nhiêu hải lý

App chạy trên điện thoại (Android và iPhone) dạng **PWA**: mở bằng trình duyệt một lần,
"Thêm vào màn hình chính", sau đó dùng như app bình thường, **kể cả khi không có mạng**.

## Tính năng
- **Cách bờ đất liền**: số to, đơn vị hải lý và km, kèm hướng về bờ gần nhất (ví dụ "bờ ở hướng Tây Bắc").
- **Đảo / đất gần nhất**: tính cả các đảo nhỏ (Lý Sơn, Phú Quý, Côn Đảo, Hoàng Sa, Trường Sa…).
- Tốc độ (hải lý/giờ, knot), hướng đi, toạ độ dạng độ-phút-giây, sai số GPS.
- **Tự động ghi chuyến đi, không cần bấm gì, không cần mở app liên tục**:
  - **Mỗi lần mở app xem là vị trí được ghi lại.** Mở lúc rời bến, vài lần ngoài khơi và lúc về bến là đủ.
  - Lần mở đầu tiên ở xa bờ hơn **1 hải lý** thì bắt đầu chuyến, lấy luôn lần mở ở bến trước đó (trong 12 giờ) làm điểm xuất phát.
  - Lần mở ở bến hoặc trên bờ thì chuyến đi được lưu vào lịch sử.
  - Quên mở app lúc về bến: lần sau mở ở ngoài khơi (hơn 6 giờ sau), app tự kết thúc chuyến cũ và bắt đầu chuyến mới.
  - Ngưỡng 1 hải lý có thể chỉnh trong Cài đặt.
- Khi đứng trên đất liền, app hiện "Bạn đang ở trên bờ" chứ không tính là đang cách bờ.
- **Lịch sử**: danh sách chuyến đi theo ngày, xem lại đường đi trên bản đồ, **tô màu theo khoảng cách ra bờ**
  (xanh < 3, vàng < 6, cam < 12, đỏ < 24, tím ≥ 24 hải lý). Đánh dấu điểm xa bờ nhất, cho biết quãng đường đã đi và tốc độ trung bình.
  Vuốt trên biểu đồ "cách bờ theo thời gian" để xem giờ, khoảng cách ra bờ và tốc độ tại từng điểm.
- **Thời tiết theo từng giờ, tới 16 ngày** tại vị trí của bạn (sóng: 8 ngày). Vuốt dải ngày để chọn ngày xa hơn:
  - **Cấp gió** (thang Beaufort), gió giật cấp mấy, hướng gió.
  - Mưa (mm và % khả năng), **dông, sấm chớp**, sóng cao bao nhiêu mét, nhiệt độ.
  - Biểu đồ cấp gió theo giờ. Bấm vào một cột để nhảy tới giờ đó trong bảng.
  - Tự cảnh báo trong ngày: gió mạnh từ cấp 6 hoặc giật từ cấp 8, có dông, sóng từ 2,5 m, mưa to, sương mù, kèm khung giờ.
  - Dự báo **cần mạng để tải**. App tự tải mỗi khi mở lúc có mạng và lưu lại, nên ra khơi mất mạng vẫn xem được bản đã tải.
    Nguồn: Open-Meteo, dự báo tự động. Luôn theo dõi thêm bản tin thời tiết biển và cảnh báo bão chính thức.
- Xuất đường đi ra file GPX (mở được bằng Google Earth, OpenCPN…).

## Vì sao dùng được khi mất mạng
- GPS trên điện thoại lấy vị trí từ vệ tinh, **không cần mạng**.
- Đường bờ biển Việt Nam, Biển Đông và Vịnh Thái Lan được cài sẵn trong app (file `coast.js`, 300 KB),
  nên khoảng cách được tính ngay trên máy.
- Bản đồ đất liền dạng đơn giản luôn hiển thị. Bản đồ chi tiết (OpenStreetMap) cần mạng,
  nhưng những vùng đã xem khi có mạng sẽ được lưu lại để xem khi ra khơi.
  **Mẹo:** trước khi đi, mở app khi còn sóng và phóng to vào khu vực sẽ đi.
- Lịch sử chuyến đi được lưu trong máy, không gửi đi đâu cả.

## Lưu ý quan trọng
- Đường đi trong lịch sử là các điểm nối từ những lần mở app. Mở app càng nhiều lần thì đường đi càng chi tiết.
- Khoảng cách tính tới **đường bờ thực tế** (dữ liệu tỷ lệ 1:10 triệu, sai số vài trăm mét). Con số này
  **chỉ để tham khảo**: không thay thế máy định vị hàng hải hay hải đồ, và không dùng để xác định ranh giới vùng biển (lãnh hải, vùng đặc quyền kinh tế).

## Cài lên điện thoại
App cần được đưa lên một địa chỉ web **https** (bắt buộc để dùng GPS và chạy offline), ví dụ GitHub Pages (miễn phí):
1. Tạo repository trên GitHub, tải toàn bộ thư mục này lên.
2. Vào Settings → Pages → Branch: `main`, thư mục `/ (root)` → Save.
3. Sau 1–2 phút có địa chỉ dạng `https://<tên>.github.io/<repo>/`.

Trên điện thoại:
- **Android (Chrome):** mở địa chỉ → cho phép Vị trí → menu ⋮ → "Thêm vào màn hình chính" / "Cài đặt ứng dụng".
- **iPhone (Safari):** mở địa chỉ → cho phép Vị trí → nút Chia sẻ → "Thêm vào MH chính".

Mở app một lần khi có mạng để app tự tải đầy đủ. Sau đó dùng được khi không có mạng.

## Các file
| File | Nội dung |
|---|---|
| `index.html` | Giao diện |
| `app.js` | GPS, tính khoảng cách, ghi và xem lịch sử |
| `coast.js` | Dữ liệu đường bờ biển (Natural Earth, public domain) |
| `weather.js` | Dự báo thời tiết theo giờ (Open-Meteo) |
| `sw.js` | Service worker: chạy offline, lưu bản đồ đã xem |
| `lib/` | Thư viện bản đồ Leaflet (đã tải sẵn) |
