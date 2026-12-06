## V3.2.0

- VI · Vá font emoji Meta ở chế độ `replace` hoặc `dummy`, giữ đủ nhãn SELinux MCS và khóa immutable theo cấu hình. Dọn mục tạm từ các bản trước trên mọi hồ sơ Android.
- VI · Bridge báo trạng thái font theo app, bước kỹ thuật gây lỗi và kết quả dọn rác. Báo cáo chẩn đoán thêm trạng thái Meta và tiếp tục chỉ xuất rule NoMount của module này.
- EN · Added Meta emoji replacement and dummy modes, full SELinux MCS labels, optional file immutability, and cleanup of stale temporary entries across Android users.
- EN · Added per-app font status, step-specific patch errors and cleanup counts. Diagnostics include Meta status and continue to scope NoMount rules to this module.

## V3.1.1

- VI · Sửa JSON trạng thái NoMount và hỗ trợ bridge WebUI dạng callback hoặc Promise. Hiển thị lỗi kỹ thuật và giữ thao tác thử lại.
- VI · Bố cục OLED với dashboard Bento, thao tác nhanh và cài đặt. Đã gỡ mục mẫu emoji.
- EN · Fixed NoMount status JSON and added callback and Promise bridge support with actionable error details.
- EN · Redesigned the OLED dashboard, quick actions, and settings. Removed emoji samples.

## V3.1.0

- VI · WebUI VI/EN mới theo iOS Settings, có mẫu emoji, trạng thái font và kết quả vá theo ứng dụng.
- VI · Báo cáo chẩn đoán chỉ xuất dữ liệu NoMount của module này. Kênh OTA chuyển sang fork SunW1011.
- EN · Redesigned bilingual WebUI with emoji samples, font verification and per-app patch results.
- EN · Diagnostic exports scope NoMount data to this module. OTA updates now use the SunW1011 fork.
