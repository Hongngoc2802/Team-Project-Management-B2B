# TeamSync — Setup, Test & Trải nghiệm

Hướng dẫn này giúp bạn cài đặt, chạy và trải nghiệm toàn bộ dự án **TeamSync**
(MERN + TypeScript) chỉ với một lệnh duy nhất, hoặc cài thủ công nếu muốn.

---

## 1. Cấu trúc thư mục

```
.
├── backend/                # Express + Mongoose API (port 8000)
│   ├── .env.example
│   ├── Dockerfile          # multi-stage: dev / build / prod
│   └── .dockerignore
├── client/                 # React + Vite UI (port 3000)
│   ├── .env.example
│   ├── Dockerfile          # multi-stage: dev / build / prod (nginx)
│   └── .dockerignore
├── docker-compose.yml      # mongo + backend + client (chế độ dev, hot-reload)
├── setup.sh                # script setup 1-lệnh cho toàn dự án
└── SETUP.md                # file bạn đang đọc
```

---

## 2. Yêu cầu hệ thống

| Công cụ           | Phiên bản tối thiểu | Bắt buộc khi               |
|-------------------|---------------------|----------------------------|
| Docker            | 24+                 | Chạy theo cách "1 lệnh"    |
| Docker Compose v2 | 2.20+ (`docker compose`) | Chạy theo cách "1 lệnh" |
| Node.js           | 20+                 | Chỉ khi dùng `--no-docker` |
| npm               | 10+                 | Chỉ khi dùng `--no-docker` |
| MongoDB           | 6+                  | Chỉ khi dùng `--no-docker` |

Tài khoản Google OAuth (Client ID / Client Secret) là **bắt buộc** nếu bạn muốn
test luồng đăng nhập bằng Google. Bạn vẫn có thể test bằng email/password mà
không cần tới Google.

---

## 3. Setup chỉ với 1 lệnh

```bash
./setup.sh
```

Script sẽ tự động:

1. Tạo `backend/.env` và `client/.env` từ các file `.env.example` (nếu chưa có).
2. Cài `node_modules` ở host cho cả `backend/` và `client/` (giúp IDE có
   intellisense, ESLint, type-check) — bỏ qua bằng `--no-install` nếu không cần.
3. Build và khởi động stack Docker: `mongo` (single-node replica set `rs0`)
   + `backend` + `client`.
4. Đợi MongoDB healthy (tự động `rs.initiate()` lần đầu).
5. Seed roles & permissions (`npm run seed`).
6. Seed dữ liệu **demo lớn** (`npm run seed:demo`) — bỏ qua bằng `--no-demo`.
7. In ra credentials demo + các URL truy cập.

Sau khi script chạy xong, mở:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000/api
- **MongoDB:** `mongodb://localhost:27017/teamsync_db`

> ⚠️ Trước khi luồng Google OAuth hoạt động, bạn cần điền `GOOGLE_CLIENT_ID` và
> `GOOGLE_CLIENT_SECRET` thật vào `backend/.env` rồi chạy lại
> `docker compose restart backend`.

### Các flag hữu ích

```bash
./setup.sh --rebuild      # build lại image không dùng cache
./setup.sh --no-demo      # chỉ seed roles, không seed demo data
./setup.sh --no-install   # bỏ qua npm install ở host
./setup.sh --down         # dừng và xoá containers (giữ volume dữ liệu)
./setup.sh --no-docker    # chỉ copy .env và npm install ở host
```

### Tài khoản demo có sẵn

Sau khi `setup.sh` chạy xong, bạn có thể login ngay với các tài khoản sau —
**mật khẩu chung cho TẤT CẢ user demo: `Password@123`**.

| Vai trò | Email                    | Ghi chú                                      |
|---------|--------------------------|----------------------------------------------|
| OWNER   | `owner@teamsync.demo`    | Sở hữu toàn bộ 3 workspace demo              |
| ADMIN   | `alice@teamsync.demo`    | Quản trị viên                                |
| ADMIN   | `brian@teamsync.demo`    | Quản trị viên                                |
| MEMBER  | `charlie@teamsync.demo`  | Thành viên (chỉ thấy / sửa task được giao)   |
| MEMBER  | `diana@teamsync.demo`    | Thành viên                                   |
| MEMBER  | `ethan@teamsync.demo`    | Thành viên                                   |
| MEMBER  | `fiona@teamsync.demo`    | Thành viên                                   |
| MEMBER  | `george@teamsync.demo`   | Thành viên                                   |
| MEMBER  | `hannah@teamsync.demo`   | Thành viên                                   |
| MEMBER  | `ivan@teamsync.demo`     | Thành viên                                   |
| MEMBER  | `julia@teamsync.demo`    | Thành viên                                   |
| MEMBER  | `kevin@teamsync.demo`    | Thành viên                                   |
| MEMBER  | `linh@teamsync.demo`     | Thành viên                                   |
| MEMBER  | `minh@teamsync.demo`     | Thành viên                                   |
| MEMBER  | `nora@teamsync.demo`     | Thành viên                                   |

Dữ liệu kèm theo:

- **3 workspace:** `Acme Corp`, `Globex Marketing`, `Initech Engineering`
- **15 project** trải đều 3 workspace (Web Platform Revamp, Mobile App v2,
  Billing & Invoicing, Q3 Brand Campaign, Infra Migration to GCP, …)
- **~500 task** được phân bố ngẫu nhiên theo status / priority / assignee /
  due date (có cả task quá hạn và task tương lai để dashboard có dữ liệu đẹp).
- Mỗi user đều có mặt ở cả 3 workspace nên bạn có thể demo luồng switch
  workspace, đổi role, lọc task theo assignee, ... mà không cần seed thêm.

Re-seed bất cứ lúc nào (xoá users/workspaces/projects/tasks cũ rồi tạo lại):

```bash
docker compose exec backend npm run seed:demo
```

---

## 4. Setup thủ công (không Docker)

```bash
# 1. Tạo file env
cp backend/.env.example backend/.env
cp client/.env.example  client/.env

# 2. Cài deps
(cd backend && npm install)
(cd client  && npm install)

# 3. Bật MongoDB local (đơn giản nhất là dùng MongoDB Atlas free tier).
#    Nếu muốn chạy local Docker thuần, phải bật replica set vì seeders dùng
#    transactions:
docker run -d --name teamsync-mongo -p 27017:27017 mongo:7 \
  --replSet rs0 --bind_ip_all
docker exec teamsync-mongo mongosh --quiet --eval \
  "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"

# 4. Seed roles + demo data
(cd backend && npm run seed)        # roles & permissions
(cd backend && npm run seed:demo)   # 15 users / 3 workspaces / ~500 tasks

# 5. Chạy 2 server ở 2 terminal riêng
(cd backend && npm run dev)               # http://localhost:8000
(cd client  && npx vite --port 3000)      # http://localhost:3000
```

---

## 4.5. AI Assistant (Gemini) — tuỳ chọn

TeamSync đã có sẵn một AI assistant chạy bằng Google Gemini (nút ✨ nổi ở
góc phải-dưới mọi trang trong workspace).

1. Lấy API key miễn phí: https://aistudio.google.com/app/apikey
2. Mở `backend/.env` và điền:
   ```dotenv
   GEMINI_API_KEY=your-key-here
   GEMINI_MODEL=gemini-2.0-flash    # mặc định, có thể đổi sang gemini-2.5-flash, ...
   ```
3. Restart backend: `docker compose restart backend` (hoặc Ctrl+C rồi
   `npm run dev` nếu đang chạy local).
4. Đăng nhập, vào một workspace, click nút ✨ — panel chat mở ra. Hỏi thử:
   - "Summarize this workspace's progress in 5 bullets."
   - "Which project has the most overdue tasks?"
   - "Draft a stand-up update from my open tasks."

Backend tự gửi kèm context của workspace hiện tại (tên, mô tả, danh sách
project, số lượng task theo status, số task quá hạn) vào prompt, nên reply
bám sát dữ liệu thật. Nếu `GEMINI_API_KEY` để trống, panel hiển thị thông
báo nhắc cấu hình và input bị disable.

API liên quan (mount sau `isAuthenticated`):

| Method | Endpoint            | Mô tả                                  |
|--------|---------------------|----------------------------------------|
| GET    | `/api/ai/status`    | `{ enabled: boolean, model: string }`  |
| POST   | `/api/ai/chat`      | Body: `{ message, workspaceId?, history? }` → `{ reply }` |

---

## 5. Cấu hình Google OAuth (tuỳ chọn)

1. Vào https://console.cloud.google.com/apis/credentials → **Create credentials**
   → **OAuth client ID** → kiểu **Web application**.
2. **Authorized JavaScript origins:** `http://localhost:3000`
3. **Authorized redirect URIs:** `http://localhost:8000/api/auth/google/callback`
4. Copy Client ID / Client Secret vào `backend/.env`.
5. Restart backend:
   ```bash
   docker compose restart backend
   ```

---

## 6. Test & Trải nghiệm các tính năng

### 6.1. Đăng ký / Đăng nhập

- **Email/Password:** vào http://localhost:3000/sign-up → tạo tài khoản → đăng nhập.
- **Google:** click nút "Sign in with Google" (cần cấu hình ở mục 5).

Sau khi đăng nhập lần đầu, hệ thống sẽ tự tạo một **workspace mặc định** cho user.

### 6.2. Workspace & thành viên

- Tạo workspace mới ở sidebar trái.
- Mở **Settings → Members** để lấy link mời (`/invite/workspace/:code/join`).
- Copy link, mở trình duyệt ẩn danh, đăng ký user thứ 2 và dán link để tham gia.

### 6.3. Project, Epic, Task

- Tạo project trong workspace.
- Tạo task: gán **status, priority, assignee, due date**.
- Lọc theo status / priority / assignee, dùng search và pagination.

### 6.4. Phân quyền (RBAC)

Roles được seed sẵn: `OWNER`, `ADMIN`, `MEMBER`.
Đăng nhập bằng user thường để kiểm tra các action bị chặn (xoá project, đổi role, ...).

### 6.5. Analytics dashboard

Vào tab **Dashboard** của một workspace để xem thống kê task.

---

## 7. Smoke test bằng cURL

```bash
# Health check (sẽ trả lỗi 400 do route gốc cố tình throw — đây là kết quả MONG ĐỢI,
# có nghĩa là server đã chạy và errorHandler hoạt động).
curl -i http://localhost:8000/

# Đăng ký
curl -i -X POST http://localhost:8000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Demo","email":"demo@test.dev","password":"Password123!"}'

# Đăng nhập (lưu cookie session)
curl -i -c cookies.txt -X POST http://localhost:8000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@test.dev","password":"Password123!"}'

# Lấy thông tin user hiện tại (dùng cookie)
curl -i -b cookies.txt http://localhost:8000/api/user/current
```

---

## 8. Lệnh thường dùng khi dev với Docker

```bash
# Xem log realtime
docker compose logs -f backend
docker compose logs -f client

# Vào shell của container
docker compose exec backend sh
docker compose exec client  sh

# Re-seed roles (xoá rồi seed lại)
docker compose exec backend npm run seed

# Cài thêm package cho backend / client
docker compose exec backend npm install <pkg>
docker compose exec client  npm install <pkg>

# Reset toàn bộ (kể cả dữ liệu Mongo)
docker compose down -v
./setup.sh
```

Hot-reload đã được bật sẵn:

- Backend dùng `ts-node-dev` → tự reload khi sửa code trong `backend/src/`.
- Frontend dùng Vite → HMR khi sửa code trong `client/src/`.

---

## 9. Build production

```bash
# Backend (image production, chạy `node dist/index.js`)
docker build -t teamsync-backend:prod --target prod ./backend

# Frontend (image nginx phục vụ static build)
docker build -t teamsync-client:prod \
  --build-arg VITE_API_BASE_URL=https://api.your-domain.com/api \
  --target prod ./client
```

> Frontend là Single Page App: nginx đã được cấu hình `try_files ... /index.html`
> để các route con (vd `/workspace/123/project/456`) vẫn refresh được.

---

## 10. Troubleshooting

| Triệu chứng                                              | Nguyên nhân & cách xử lý                                                                 |
|----------------------------------------------------------|------------------------------------------------------------------------------------------|
| `MONGO_URI` thiếu / DB không kết nối                     | Kiểm tra `backend/.env`. Khi chạy Docker, compose đã ghi đè URI thành `mongodb://mongo:27017/teamsync_db`. |
| Frontend gọi API trả `Network Error`                     | `VITE_API_BASE_URL` trong `client/.env` phải trùng với địa chỉ backend (`http://localhost:8000/api`). Sửa xong cần restart container client. |
| Đăng nhập Google trả `redirect_uri_mismatch`             | Redirect URI ở Google Console phải khớp **chính xác** `GOOGLE_CALLBACK_URL` trong `.env`. |
| Cookie session không lưu                                  | Trên trình duyệt, FE và BE phải cùng scheme (cả hai đều `http://localhost`). Khi deploy lên domain thật, đặt `NODE_ENV=production` để cookie được set `secure`. |
| Port 3000/8000/27017 bị chiếm                             | Sửa cổng map ở `docker-compose.yml` (vd `"3001:3000"`) hoặc dừng tiến trình đang chiếm.    |
| Container backend báo lỗi `Cannot find module`            | Volume `backend_node_modules` đã cũ. Chạy `docker compose down -v && ./setup.sh --rebuild`. |

---

## 11. Cleanup

```bash
./setup.sh --down        # dừng containers, giữ dữ liệu Mongo
docker compose down -v   # dừng + xoá toàn bộ volume (mất data)
```
