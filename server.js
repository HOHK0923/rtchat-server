const WebSocket = require('ws');
const express = require('express');
const cors = require('cors');
const http = require('http');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// 대기 중인 사용자와 활성 채팅방 관리
let waitingUsers = [];
let activeChats = new Map(); // chatId -> {user1, user2}
let userConnections = new Map(); // userId -> {ws, chatId, partnerId}

// 고유 ID 생성
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 사용자 매칭
function matchUsers() {
  while (waitingUsers.length >= 2) {
    const user1 = waitingUsers.shift();
    const user2 = waitingUsers.shift();

    const chatId = generateId();

    // 채팅방 생성
    activeChats.set(chatId, { user1: user1.id, user2: user2.id });

    // 사용자 정보 업데이트
    const conn1 = userConnections.get(user1.id);
    const conn2 = userConnections.get(user2.id);

    if (conn1 && conn2) {
      conn1.chatId = chatId;
      conn1.partnerId = user2.id;
      conn1.partnerName = user2.name;

      conn2.chatId = chatId;
      conn2.partnerId = user1.id;
      conn2.partnerName = user1.name;

      // 매칭 성공 알림
      conn1.ws.send(JSON.stringify({
        type: 'matched',
        partnerId: user2.id,
        partnerName: user2.name
      }));

      conn2.ws.send(JSON.stringify({
        type: 'matched',
        partnerId: user1.id,
        partnerName: user1.name
      }));

      console.log(`Matched: ${user1.name} with ${user2.name}`);
    }
  }
}

// WebSocket 연결 처리
wss.on('connection', (ws) => {
  const userId = generateId();
  console.log(`New connection: ${userId}`);

  userConnections.set(userId, {
    ws: ws,
    chatId: null,
    partnerId: null,
    partnerName: null
  });

  // 연결 성공 메시지
  ws.send(JSON.stringify({
    type: 'connected',
    userId: userId
  }));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const userConn = userConnections.get(userId);

      switch (data.type) {
        case 'find_partner':
          // 사용자를 대기열에 추가
          const userName = data.userName || `익명${Math.floor(1000 + Math.random() * 9000)}`;
          waitingUsers.push({ id: userId, name: userName });
          console.log(`User ${userName} is waiting. Queue size: ${waitingUsers.length}`);

          // 매칭 시도
          matchUsers();
          break;

        case 'send_message':
          // 메시지를 상대방에게 전달
          if (userConn && userConn.partnerId) {
            const partnerConn = userConnections.get(userConn.partnerId);
            if (partnerConn && partnerConn.ws.readyState === WebSocket.OPEN) {
              partnerConn.ws.send(JSON.stringify({
                type: 'receive_message',
                message: data.message,
                from: userId
              }));
            }
          }
          break;

        case 'disconnect_chat':
          // 채팅 종료
          if (userConn && userConn.partnerId) {
            const partnerConn = userConnections.get(userConn.partnerId);
            if (partnerConn) {
              // 상대방에게 종료 알림
              if (partnerConn.ws.readyState === WebSocket.OPEN) {
                partnerConn.ws.send(JSON.stringify({
                  type: 'partner_disconnected'
                }));
              }

              // 상대방 채팅 정보 초기화
              partnerConn.chatId = null;
              partnerConn.partnerId = null;
              partnerConn.partnerName = null;
            }

            // 채팅방 제거
            if (userConn.chatId) {
              activeChats.delete(userConn.chatId);
            }

            // 현재 사용자 채팅 정보 초기화
            userConn.chatId = null;
            userConn.partnerId = null;
            userConn.partnerName = null;
          }
          break;
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  });

  ws.on('close', () => {
    console.log(`Connection closed: ${userId}`);

    const userConn = userConnections.get(userId);
    if (userConn) {
      // 대기열에서 제거
      waitingUsers = waitingUsers.filter(u => u.id !== userId);

      // 채팅 중이었다면 상대방에게 알림
      if (userConn.partnerId) {
        const partnerConn = userConnections.get(userConn.partnerId);
        if (partnerConn && partnerConn.ws.readyState === WebSocket.OPEN) {
          partnerConn.ws.send(JSON.stringify({
            type: 'partner_disconnected'
          }));
        }

        // 채팅방 제거
        if (userConn.chatId) {
          activeChats.delete(userConn.chatId);
        }
      }
    }

    userConnections.delete(userId);
  });

  ws.on('error', (error) => {
    console.error(`WebSocket error for ${userId}:`, error);
  });
});

// 상태 확인 API
app.get('/status', (req, res) => {
  res.json({
    onlineUsers: userConnections.size,
    waitingUsers: waitingUsers.length,
    activeChats: activeChats.size
  });
});

app.get('/', (req, res) => {
  res.send('RTchat Server is running!');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`WebSocket: ws://localhost:${PORT}`);
  console.log(`HTTP: http://localhost:${PORT}`);
});
