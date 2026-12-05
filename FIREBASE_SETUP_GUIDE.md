# Hướng Dẫn Gắn Google Firebase Lưu Tài Khoản Đăng Ký & Đăng Nhập

Ứng dụng đã tích hợp sẵn **Firebase Authentication (Email/Password)** và **Cloud Firestore** tại [firebaseConfig.js](src/config/firebaseConfig.js) và [authService.js](src/services/authService.js).  
Bạn chỉ cần làm theo **4 bước (~2 phút)** sau để toàn bộ tài khoản đăng ký từ cả Web và app iOS `.ipa` được lưu trực tiếp lên Google Firebase của bạn:

---

## Bước 1: Tạo Project trên Google Firebase (Miễn phí)
1. Truy cập https://console.firebase.google.com và đăng nhập bằng Gmail của bạn.
2. Bấm **Create a project (Tạo dự án)** -> đặt tên `chinese-ai-talk` -> bấm **Continue** -> **Create project**.

## Bước 2: Bật Authentication (Email / Password) & Tạo Firestore
1. Ở menu bên trái, vào **Build -> Authentication** -> bấm **Get started**.
2. Chọn tab **Sign-in method** -> bấm **Email/Password** -> gạt bật **Enable** -> **Save**.
3. Vào tab **Authentication -> Settings -> Authorized domains** -> bấm **Add domain** và thêm tên miền web của bạn (ví dụ `chinese-ai-talk.vercel.app`, mặc định `localhost` đã có sẵn).
4. Ở menu bên trái, vào **Build -> Firestore Database** -> bấm **Create database** -> chọn khu vực gần Việt Nam (ví dụ `asia-southeast1 (Singapore)`) -> chọn **Start in production mode** -> dán Rules dưới đây để mỗi tài khoản chỉ đọc/ghi được hồ sơ của chính mình:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

## Bước 3: Lấy `firebaseConfig`
1. Bấm vào biểu tượng bánh răng **Project settings (Cài đặt dự án)** góc trên bên trái.
2. Kéo xuống mục **Your apps** -> bấm biểu tượng Web **`</>`** -> đặt tên `ChineseAITalk Web` -> bấm **Register app**.
3. Copy 6 thông số trong `firebaseConfig`:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`

## Bước 4: Dán cấu hình vào App (Web Vercel + iOS `.ipa`)
Có 2 cách đơn giản (chọn 1 trong 2 hoặc cả 2):

- **Cách nhanh nhất (áp dụng đồng thời cho cả Web lẫn file `.ipa`):**
  Mở [src/config/firebaseConfig.js](src/config/firebaseConfig.js) và điền 6 giá trị vừa copy vào `FIREBASE_STATIC_CONFIG`, sau đó commit & push lên GitHub `main`. Vercel sẽ tự deploy web mới và GitHub Actions sẽ tự build file `ChineseAITalk.ipa` mới có sẵn Firebase!

- **Cách dùng biến môi trường (cho Vercel / GitHub Actions Secrets):**
  Thêm 6 biến sau vào **Vercel -> Project Settings -> Environment Variables** (và **GitHub Repo -> Settings -> Secrets and variables -> Actions** nếu muốn nạp khi build `.ipa`):
  - `VITE_FIREBASE_API_KEY`
  - `VITE_FIREBASE_AUTH_DOMAIN`
  - `VITE_FIREBASE_PROJECT_ID`
  - `VITE_FIREBASE_STORAGE_BUCKET`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - `VITE_FIREBASE_APP_ID`

> Sau khi gắn xong, vào **Firebase Console -> Authentication -> Users** và **Firestore Database -> Data -> `users`**, mọi tài khoản người học đăng ký mới sẽ hiển thị theo thời gian thực!
