# Đưa 혼저맑음 lên CH Play

Bản nháp ngày 2026-12-18. Câu hỏi và giới hạn trong Play Console có thể thay đổi, hãy đọc kỹ từng câu trước khi gửi.

## 1. Thông tin gói Android

App Android mở trang https://honjeo-malgeum.vercel.app ở chế độ toàn màn hình (Trusted Web Activity). Khi cập nhật trang web, app cũng cập nhật theo, thường không cần tải gói mới lên CH Play.

| Mục | Giá trị |
|---|---|
| Package ID | `com.honjeomalgeum.app` (không đổi được sau khi tải lên CH Play) |
| Tên app | 혼저맑음 |
| Phiên bản đầu | 1.0.0 (mã 1) |
| Trang mở đầu | `/?source=pwa` |
| Màu thanh trạng thái | `#0EA5E9` |
| Màu nền khi mở | `#F0F9FF` |
| Hướng màn hình | Dọc |
| Quyền vị trí (location delegation) | Bật |
| Thanh toán Google Play | Tắt |
| Công cụ đóng gói | https://www.pwabuilder.com |

**Khóa ký app:** công cụ sẽ tạo một file khóa và mật khẩu. Hãy sao lưu cả hai ở nơi an toàn. Không gửi cho ai và không đưa lên GitHub.

**Liên kết app với trang web:** cần file `public/.well-known/assetlinks.json`. File này chứa mã SHA-256 của khóa, nên chỉ tạo được sau khi đóng gói. Cần cả hai mã:

1. Mã của khóa tải lên, có trong gói vừa tạo.
2. Mã của khóa Google dùng để ký, xem trong Play Console sau khi tải gói lên (mục App signing).

Nếu thiếu mã thứ hai, app tải từ CH Play sẽ hiện thanh địa chỉ trình duyệt.

## 2. Nội dung trang giới thiệu

### Tiếng Hàn (ngôn ngữ chính)

**Tên app**

```text
혼저맑음 - 제주 날씨 대피소
```

**Mô tả ngắn**

```text
지금 비가 온다면? 제주에서 가까운 맑은 곳을 찾아 드려요.
```

**Mô tả đầy đủ**

```text
제주는 한쪽에 비가 와도 다른 쪽은 맑을 때가 많아요. 혼저맑음은 지금 있는 곳에서 가까운 맑은 곳을 찾아 주는 제주 여행 날씨 앱이에요.

■ 맑은 곳 추천
제주를 6개 권역으로 나눠 날씨를 비교하고, 가까운 맑은 권역과 예상 이동 시간을 알려 드려요.

■ 제주 날씨 지도
위성지도에서 권역별 날씨, 내 위치, 추천 장소를 한눈에 볼 수 있어요.

■ 관광지별 날씨
관광지 30곳의 기온, 체감온도, 바람, 강수확률과 지금 가기 좋은지를 확인하세요.

■ 실시간 CCTV
제주 해안과 산간의 CCTV로 실제 하늘을 출발 전에 볼 수 있어요.

■ 밤 여행
야시장과 야경 명소의 운영 시간과 밤 날씨를 함께 보여 드려요.

■ 여행자 제보
카카오로 로그인하면 지금 보고 있는 하늘을 다른 여행자와 나눌 수 있어요.

로그인하지 않아도 날씨, 지도, CCTV를 볼 수 있어요.
한국어, 영어, 베트남어, 중국어, 일본어, 러시아어를 지원해요.

[꼭 확인해 주세요]
- 이 앱은 개인이 만든 앱이며 기상청, 제주특별자치도 등 정부기관을 대표하지 않아요.
- 날씨 자료: 기상청 단기예보 (공공데이터포털 https://www.data.go.kr)
- CCTV: 제주특별자치도 재난안전대책본부 (https://bangjae.jeju.go.kr), 국가교통정보센터 (https://www.its.go.kr)
- 행사 정보: 한국관광공사 (공공데이터포털 https://www.data.go.kr)
- 날씨와 추천은 참고 정보예요. 실제 하늘과 다를 수 있으니 출발 전에 기상특보를 확인해 주세요.
```

### Tiếng Anh

**Tên app**

```text
Honjeo Malgeum: Jeju Weather
```

**Mô tả ngắn**

```text
Raining in Jeju? Find a nearby place where it is clear right now.
```

**Mô tả đầy đủ**

```text
In Jeju, one side of the island can be rainy while the other is clear. Honjeo Malgeum finds a nearby clear area from where you are now.

■ Clear-sky suggestions
Compare the weather in 6 areas and see the nearest clear one with an estimated driving time.

■ Jeju weather map
See area weather, your location and suggested places on a satellite map.

■ Weather by attraction
Check temperature, wind, chance of rain and whether now is a good time to visit for 30 attractions.

■ Live CCTV
Look at the real sky through coastal and mountain cameras before you leave.

■ Night trips
See opening hours and night weather for markets and night views.

■ Traveler reports
Log in with Kakao to share the sky you are seeing with other travelers.

Weather, map and CCTV work without logging in.
Available in Korean, English, Vietnamese, Chinese, Japanese and Russian.

[Please note]
- This app was made by an individual. It does not represent the Korea Meteorological Administration, Jeju Province or any other government agency.
- Weather data: Korea Meteorological Administration (https://www.data.go.kr)
- CCTV: Jeju disaster safety headquarters (https://bangjae.jeju.go.kr), National Transport Information Center (https://www.its.go.kr)
- Events: Korea Tourism Organization (https://www.data.go.kr)
- Weather and suggestions are for reference only. Check official weather warnings before you travel.
```

### Thông tin khác

| Mục | Giá trị |
|---|---|
| Danh mục | Thời tiết |
| Chính sách bảo mật | https://honjeo-malgeum.vercel.app/privacy.html |
| Liên kết xóa tài khoản | https://honjeo-malgeum.vercel.app/privacy.html#delete-account |
| Email liên hệ | Bạn tự chọn. Email này sẽ hiển thị công khai. |
| Có quảng cáo | Không |
| Có mua hàng trong app | Không |

## 3. Trả lời mục An toàn dữ liệu

Bản nháp dựa trên cách app đang hoạt động. Mọi kết nối của app đều dùng HTTPS.

| Dữ liệu | Thu thập? | Bắt buộc? | Dùng để làm gì |
|---|---|---|---|
| Vị trí gần đúng | Có, gửi số ô lưới 5 km, không lưu | Không | Thời tiết tại chỗ người dùng |
| Vị trí chính xác | Không, chỉ xử lý trên điện thoại | | Hiện vị trí trên bản đồ |
| Biệt danh và tên Kakao | Có, khi đăng nhập | Không | Tài khoản, bài báo cáo |
| Email | Có, nếu người dùng đồng ý trên Kakao | Không | Tài khoản |
| Mã người dùng Kakao | Có, khi đăng nhập | Không | Tài khoản |
| Ảnh hồ sơ (địa chỉ ảnh) | Có, nếu người dùng đồng ý trên Kakao | Không | Tài khoản, không hiển thị |
| Bài báo cáo thời tiết | Có, khi đăng bài | Không | Cộng đồng |

- Người dùng có thể xóa dữ liệu: **Có**, trong app và trên web.
- Giọng nói: trình duyệt có thể gửi âm thanh đến nhà cung cấp trình duyệt để nhận dạng. App không lưu âm thanh.

## 4. Những câu hỏi khác

- **App yêu cầu đăng nhập?** Một phần. Người duyệt chọn "로그인 없이 둘러보기" để xem app. Chỉ phần chia sẻ báo cáo cần Kakao.
- **Nội dung do người dùng tạo?** Có. App có nút báo cáo bài viết, tự ẩn bài bị báo cáo 3 lần, và cho xóa bài của mình. Chưa có chức năng chặn một người dùng.
- **App của chính phủ?** Không.
- **Đối tượng:** từ 14 tuổi. Chọn nhóm tuổi phù hợp nhất mà Play Console đưa ra, không chọn trẻ em.

## 5. Việc cần làm

### Bạn làm

- [ ] Tạo tài khoản tại https://play.google.com/console và trả 25 USD
- [ ] Xác minh danh tính và điện thoại Android
- [ ] Tìm ít nhất 12 người dùng Android, nên có 15 người, và xin địa chỉ Gmail của họ
- [ ] Sao lưu file khóa và mật khẩu
- [ ] Nhờ mọi người tham gia thử nghiệm liên tục 14 ngày, không rời giữa chừng

### Claude làm

- [x] Cho xem app không cần đăng nhập
- [x] Viết nội dung trang giới thiệu
- [ ] Đóng gói app
- [ ] Tạo `assetlinks.json`
- [ ] Chụp ảnh màn hình và làm ảnh bìa 1024 × 500
