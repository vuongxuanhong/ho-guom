# Sa bàn Hồ Gươm

Một sa bàn thu nhỏ Hồ Hoàn Kiếm và các phố quanh hồ, dựng bằng [three.js](https://threejs.org).
Mọi thứ đều được sinh ra từ code: không dùng ảnh, không dùng mô hình dựng sẵn, không có hình người.
Kể cả texture (gạch, ngói, lá cây, biển hiệu) cũng được vẽ bằng canvas lúc chạy.

**Xem trực tiếp:** https://vuongxuanhong.github.io/ho-guom/

![Toàn cảnh](docs/tong-quan.jpg)

## Có gì trong sa bàn

- **Quanh hồ:** Tháp Rùa, cầu Thê Húc, đền Ngọc Sơn, Tháp Bút, Đài Nghiên, nhà Thủy Tạ, tháp Hòa Phong.
- **Phố xung quanh:** Bưu điện Hà Nội (đồng hồ trên tháp chạy theo giờ thật, mặt đồng hồ sáng về đêm), Nhà thờ Lớn, Hàm Cá Mập, Tràng Tiền Plaza, đền Bà Kiệu.
- **Nhà ống:** cửa hàng ở tầng trệt có không gian bên trong, ban công chuồng cọp, bồn nước inox trên mái.
- **Vỉa hè:** xe máy, trà đá ghế nhựa, cột điện dây chằng chịt, xích lô, xe đạp chở hoa, xe điện.
- **Theo giờ thật:** mặc định mặt trời chạy theo đồng hồ của người xem, theo độ cao mặt trời thật ở Hà Nội đúng ngày hôm đó. Buổi chiều muộn là chiều tà, buổi tối thì phố lên đèn. Các nút Ban ngày, Chiều tà, Phố lên đèn để chọn tay; nút 🕒 để quay lại giờ thật.

## Điều khiển

| Thao tác | Tác dụng |
|---|---|
| Nhấp đúp vào một chỗ | Lấy chỗ đó làm tâm xoay |
| Kéo chuột trái | Xoay quanh tâm |
| Kéo chuột phải | Dời tâm dọc theo mặt đất |
| Cuộn chuột | Tiến hoặc lùi về phía con trỏ |
| W A S D / phím mũi tên | Đi; Q E để quay, R F để lên xuống, giữ Shift để đi nhanh |
| Menu **📍 Đến nơi…** | Bay tới một công trình |
| `?t=17:20` trên địa chỉ | Giả lập giờ để xem thử |
| **🚶 Dạo quanh hồ** | Tour tự động khoảng 4,5 phút, đi quanh hồ và các phố; Esc để dừng |

![Tour dạo quanh hồ](docs/tour.jpg)

## Chạy trên máy

Không cần build. Chỉ cần một máy chủ tĩnh bất kỳ:

```bash
python3 serve.py 8765   # rồi mở http://localhost:8765
```

`serve.py` tắt cache của trình duyệt, để mỗi lần sửa code xong chỉ cần tải lại trang.
Trước khi commit, chạy `python3 tools/stamp.py`. Lệnh này gắn mã phiên bản vào đường dẫn các module, để người xem trên GitHub Pages không bị lẫn file cũ trong bộ nhớ đệm với file mới.
three.js r188 đã được đưa sẵn vào `vendor/three` (chỉ gồm các file cần dùng, kèm giấy phép MIT của three.js).

Chụp ảnh tự động (cần `npm i` để có playwright-core, và Chrome):

```bash
./shot.sh full rua@0.88 tour:120   # tên góc nhìn [@giờ trong ngày], ảnh lưu vào shots/
```

## Cấu trúc

| File | Nội dung |
|---|---|
| `src/layout.js` | Hình hồ, đường vòng quanh hồ, các phố toả ra |
| `src/ground.js` | Nền, kè hồ, bãi cỏ, vạch đường, bàn gỗ đặt sa bàn |
| `src/landmarks.js` | Các công trình |
| `src/buildings.js` | Nhà ống |
| `src/street.js` | Đồ vật trên phố, đèn đêm |
| `src/trees.js` | Cây cối |
| `src/tour.js` | Tour dạo quanh hồ |
| `src/main.js` | Ánh sáng, mặt nước, ngày/đêm, điều khiển camera |
