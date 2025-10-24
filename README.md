# RTchat Server

RTchat 랜덤채팅 애플리케이션을 위한 WebSocket 서버입니다.

## 설치 방법

```bash
npm install
```

## 실행 방법

### 개발 모드
```bash
npm run dev
```

### 프로덕션 모드
```bash
npm start
```

## 환경 변수

- `PORT`: 서버 포트 (기본값: 3000)

## API 엔드포인트

- `GET /`: 서버 상태 확인
- `GET /status`: 현재 접속자 수, 대기열, 활성 채팅 수 확인

## WebSocket 메시지 타입

### 클라이언트 -> 서버

1. `find_partner`: 랜덤 매칭 요청
   ```json
   {
     "type": "find_partner",
     "userName": "익명1234"
   }
   ```

2. `send_message`: 메시지 전송
   ```json
   {
     "type": "send_message",
     "message": "안녕하세요"
   }
   ```

3. `disconnect_chat`: 채팅 종료
   ```json
   {
     "type": "disconnect_chat"
   }
   ```

### 서버 -> 클라이언트

1. `connected`: 서버 연결 완료
   ```json
   {
     "type": "connected",
     "userId": "abc123"
   }
   ```

2. `matched`: 매칭 성공
   ```json
   {
     "type": "matched",
     "partnerId": "def456",
     "partnerName": "익명5678"
   }
   ```

3. `receive_message`: 메시지 수신
   ```json
   {
     "type": "receive_message",
     "message": "안녕하세요",
     "from": "def456"
   }
   ```

4. `partner_disconnected`: 상대방 연결 종료
   ```json
   {
     "type": "partner_disconnected"
   }
   ```

## 24시간 서버 구동

### Railway (무료 플랜 500시간/월)
1. https://railway.app 가입
2. "New Project" -> "Deploy from GitHub repo" 또는 "Empty Project"
3. 서버 코드 업로드
4. 자동으로 `package.json` 인식하여 배포

### Render (무료 플랜)
1. https://render.com 가입
2. "New" -> "Web Service"
3. GitHub 저장소 연결 또는 코드 업로드
4. Build Command: `npm install`
5. Start Command: `npm start`

### Heroku (유료)
1. https://heroku.com 가입
2. Heroku CLI 설치
3. 프로젝트 루트에서:
   ```bash
   heroku login
   heroku create your-app-name
   git push heroku main
   ```

## 웹 배포 URL 설정

배포 후 받은 URL을 Flutter 앱의 WebSocket 연결 주소로 사용하세요.

예: `wss://your-app.railway.app` 또는 `wss://your-app.onrender.com`
