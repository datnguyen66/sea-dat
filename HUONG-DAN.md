# ⚓ Đi Biển – app xem cách bờ bao nhiêu hải lý

App chạy trên điện thoại (Android và iPhone) dạng **PWA**: mở bằng trình duyệt một lần,
"Thêm vào màn hình chính", sau đó dùng như app bình thường, **kể cả khi không có mạng**.

## Tính năng
- **Cách bờ đất liền**: số to, đơn vị hải lý và km, kèm hướng về bờ gần nhất (ví dụ "bờ ở hướng Tây Bắc").
- **Đảo / đất gần nhất**: tính cả các đảo nhỏ (Lý Sơn, Phú Quý, Côn Đảo, Hoàng Sa, Trường Sa…).
- Tốc độ (hải lý/giờ, knot), hướng đi, toạ độ dạng độ-phút-giây, sai số GPS.
- **Tự động ghi chuyến đi, không cần bấm gì**:
  - Khi thuyền ra xa bờ hơn **1 hải lý**, app tự bắt đầu ghi (gồm cả đoạn rời bến trước đó).
  - Khi vào lại bờ (gần bờ dưới nửa hải lý, lên bờ, hoặc về lại bến xuất phát) và ở đó **20 phút**, app tự lưu thành 1 chuyến đi.
  - Đi ngang qua gần đảo một lúc thì không bị cắt chuyến. GPS nhiễu ở bến thì không tạo chuyến rác.
  - Hai con số 1 hải lý và 20 phút có thể chỉnh trong Cài đặt.
- Khi đứng trên đất liền, app hiện "Bạn đang ở trên bờ" chứ không tính là đang cách bờ.
- **Lịch sử**: danh sách chuyến đi theo ngày, xem lại đường đi trên bản đồ, **tô màu theo khoảng cách ra bờ**
  (xanh < 3, vàng < 6, cam < 12, đỏ < 24, tím ≥ 24 hải lý). Đánh dấu điểm xa bờ nhất, cho biết quãng đường đã đi và tốc độ trung bình.
  Vuốt trên biểu đồ "cách bờ theo thời gian" để xem giờ, khoảng cách ra bờ và tốc độ tại từng điểm.
- **Thời tiết theo từng giờ** (3 ngày) tại vị trí của bạn:
  - **Cấp gió** (thang Beaufort), gió giật cấp mấy, hướng gió.
  - Mưa (mm và % khả năng), **dông, sấm chớp**, sóng cao bao nhiêu mét, nhiệt độ.
  - Biểu đồ cấp gió theo giờ. Bấm vào một cột để nhảy tới giờ đó trong bảng.
  - Tự cảnh báo trong ngày: gió mạnh từ cấp 6 hoặc giật từ cấp 8, có dông, sóng từ 2,5 m, mưa to, sương mù, kèm khung giờ.
  - Dự báo **cần mạng để tải**. App tự tải mỗi khi mở lúc có mạng và lưu lại, nên ra khơi mất mạng vẫn xem được bản đã tải.
    Nguồn: Open-Meteo, dự báo tự động. Luôn theo dõi thêm bản tin thời tiết biển và cảnh báo bão chính thức.
- Cảnh báo (rung + báo đỏ) khi ra xa bờ hơn số hải lý bạn đặt.
- Xuất GPX (mở được bằng Google Earth, OpenCPN…), sao lưu và khôi phục dữ liệu.

## Vì sao dùng được khi mất mạng
- GPS trên điện thoại lấy vị trí từ vệ tinh, **không cần mạng**.
- Đường bờ biển Việt Nam, Biển Đông và Vịnh Thái Lan được cài sẵn trong app (file `coast.js`, 300 KB),
  nên khoảng cách được tính ngay trên máy.
- Bản đồ đất liền dạng đơn giản luôn hiển thị. Bản đồ chi tiết (OpenStreetMap) cần mạng,
  nhưng những vùng đã xem khi có mạng sẽ được lưu lại để xem khi ra khơi.
  **Mẹo:** trước khi đi, mở app khi còn sóng và phóng to vào khu vực sẽ đi.
- Lịch sử chuyến đi được lưu trong máy, không gửi đi đâu cả.

## Lưu ý quan trọng
- Trình duyệt chỉ đọc GPS khi app **đang mở trên màn hình**. Hãy **mở app trước khi rời bến** và để mở suốt chuyến
  (app tự giữ màn hình sáng; bạn có thể giảm độ sáng và cắm sạc). Nếu tắt màn hình, đoạn đường lúc đó sẽ không được ghi.
  Mở lại khi còn ngoài biển thì app ghi tiếp chuyến đang dở. Mở lại khi đã ở bờ thì app tự kết thúc chuyến cũ.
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
