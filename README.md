# Messenger-repeative
Đây chủ yếu một dự án nhỏ nhằm mục đích học tập về AI và học nguyên lý cách hoạt Vide Code. Một tiện ích mở rộng (extension) cho phép gửi các nội dung tin nhắn với số lần lặp mong muốn trong một khoảng thời gian được đặt. 

### Messenger Repeater (MVP)

> Tiện ích Chrome/Edge/Brave (Manifest V3) lặp lại một tin nhắn, có giới hạn, trong cuộc trò chuyện bạn đang mở.

### **Hướng dẫn cài đặt**
1. Giải nén thư mục.
2. Mở chrome://extensions, bật Developer mode.
3. Bấm Load unpacked, chọn thư mục messenger-repeater.
4. Mở messenger.com hoặc facebook.com/messages và tải lại trang (F5).

### **Hướng dẫn sử dụng**
+ Mở một cuộc trò chuyện, bấm biểu tượng tiện ích, nhập nội dung, bấm Bắt đầu rồi Xác nhận gửi.
 
### **Giới hạn an toàn**
+ Tối đa 20 tin mỗi phiên, cách nhau ít nhất 30 giây, không có chế độ vô hạn.
+ Tự tạm dừng khi đổi cuộc trò chuyện, mất mạng, có bản nháp hoặc gửi lỗi.
+ Đóng hoặc tải lại tab là hủy phiên.

### **Lưu ý**
+ Meta hạn chế việc tự động hóa. Tài khoản có thể bị khóa, nên thử bằng tài khoản phụ và nhắn cho người đã đồng ý.
+ Messenger có thể đổi giao diện bất cứ lúc nào. Nếu không gửi được, sửa composer() và SEND_LABELS trong content.js.
+ Khi tab chạy nền, trình duyệt có thể làm lượt gửi trễ hơn.
+ Checklist kiểm thử thủ công
+ Chrome nhận tiện ích, popup hiển thị đúng
+ Dữ liệu không hợp lệ bị từ chối
+ Nếu đổi cuộc trò chuyện, đóng tab, ngắt mạng sẽ bị dừng lại.
