// Gabinete Virtual de Campanha - servidor
// Reaproveita a mesma arquitetura do escritório virtual (Node + Express + Socket.io)
// Rode com: node server.js  (ou pm2 start server.js --name gabinete-virtual)

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const PORT = process.env.PORT || 3002;

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

// Estado em memória (protótipo - sem banco de dados)
const players = {}; // socket.id -> { id, name, role, color, room, x, y, away, camOn, micOn }
const questions = []; // { id, room, author, text, answered }
let questionSeq = 1;

function publicPlayers() {
  return Object.values(players).map(p => ({
    id: p.id, name: p.name, role: p.role, color: p.color,
    room: p.room, x: p.x, y: p.y, away: p.away, camOn: p.camOn, micOn: p.micOn
  }));
}

function broadcastState() {
  io.emit('state', publicPlayers());
}

io.on('connection', (socket) => {
  socket.on('join', ({ name, role, color }) => {
    players[socket.id] = {
      id: socket.id,
      name: (name || 'Visitante').slice(0, 30),
      role: role === 'candidato' || role === 'equipe' ? role : 'eleitor',
      color: color || '#4f8ef7',
      room: 'recepcao',
      x: 150, y: 350,
      away: false,
      camOn: false,
      micOn: false
    };
    socket.emit('joined', { id: socket.id, questions });
    broadcastState();
  });

  socket.on('move', ({ x, y, room }) => {
    const p = players[socket.id];
    if (!p) return;
    p.x = x; p.y = y; p.room = room; p.away = false;
    // posição é retransmitida para todos (mapa único); chat/video são filtrados por sala no cliente/servidor
    socket.broadcast.emit('playerMoved', { id: socket.id, x, y, room });
  });

  socket.on('away', (isAway) => {
    const p = players[socket.id];
    if (!p) return;
    p.away = !!isAway;
    io.emit('playerAway', { id: socket.id, away: p.away });
  });

  socket.on('chat', ({ room, message }) => {
    const p = players[socket.id];
    if (!p || !message) return;
    const text = String(message).slice(0, 500);
    // envia só para quem está na mesma sala agora
    Object.values(players).forEach(other => {
      if (other.room === room) {
        io.to(other.id).emit('chat', {
          from: p.id, name: p.name, role: p.role, color: p.color, room, message: text, ts: Date.now()
        });
      }
    });
  });

  socket.on('emote', ({ room, emoji }) => {
    const p = players[socket.id];
    if (!p) return;
    Object.values(players).forEach(other => {
      if (other.room === room) {
        io.to(other.id).emit('emote', { id: p.id, emoji });
      }
    });
  });

  // Q&A do Auditório
  socket.on('question:new', ({ text }) => {
    const p = players[socket.id];
    if (!p || !text) return;
    const q = {
      id: questionSeq++,
      room: 'auditorio',
      author: p.name,
      authorId: p.id,
      text: String(text).slice(0, 300),
      answered: false,
      ts: Date.now()
    };
    questions.push(q);
    io.emit('question:new', q);
  });

  socket.on('question:answer', ({ id }) => {
    const p = players[socket.id];
    if (!p || (p.role !== 'candidato' && p.role !== 'equipe')) return;
    const q = questions.find(q => q.id === id);
    if (q) {
      q.answered = true;
      io.emit('question:update', q);
    }
  });

  // Sinalização WebRTC (mesh simples, ponto a ponto)
  socket.on('rtc:signal', ({ to, data }) => {
    io.to(to).emit('rtc:signal', { from: socket.id, data });
  });

  socket.on('media:toggle', ({ camOn, micOn }) => {
    const p = players[socket.id];
    if (!p) return;
    if (typeof camOn === 'boolean') p.camOn = camOn;
    if (typeof micOn === 'boolean') p.micOn = micOn;
    io.emit('media:update', { id: p.id, camOn: p.camOn, micOn: p.micOn });
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerLeft', { id: socket.id });
  });
});

server.listen(PORT, () => {
  console.log(`Gabinete Virtual de Campanha rodando na porta ${PORT}`);
});
