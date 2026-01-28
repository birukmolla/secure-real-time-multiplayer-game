require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner');

const app = express();

// --- Security (Tests 16, 17, 18, 19) ---
app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cors({origin: '*'})); 

app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  });

fccTestingRoutes(app);

app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

// --- Socket.io Logic (Tests 2, 14, 15) ---
const io = socket(server);
let connectedPlayers = [];
const canvasWidth = 640;
const canvasHeight = 480;

// Initial item state
let item = {
  x: Math.floor(Math.random() * (canvasWidth - 20)),
  y: Math.floor(Math.random() * (canvasHeight - 20)) + 60,
  value: 1,
  id: Date.now()
};

io.on('connection', (socket) => {
  console.log(`New player connected: ${socket.id}`);

  // Create new player object on connection
  const newPlayer = {
    id: socket.id,
    x: Math.floor(Math.random() * (canvasWidth - 30)),
    y: Math.floor(Math.random() * (canvasHeight - 30)) + 60,
    score: 0
  };
  connectedPlayers.push(newPlayer);

  // Send initial state to the new player
  socket.emit('init', { id: socket.id, players: connectedPlayers, item });

  // Broadcast to others that a new player joined
  socket.broadcast.emit('new-player', newPlayer);

  // Handle movement updates (Test 14)
  socket.on('update-player', (updatedPlayer) => {
    const playerIndex = connectedPlayers.findIndex(p => p.id === socket.id);
    if (playerIndex !== -1) {
      connectedPlayers[playerIndex] = updatedPlayer;
      io.emit('update-game', { players: connectedPlayers, item });
    }
  });

  // Handle item collection
  socket.on('item-collected', () => {
    const player = connectedPlayers.find(p => p.id === socket.id);
    if (player) {
      player.score += item.value;
      // Generate new item
      item = {
        x: Math.floor(Math.random() * (canvasWidth - 20)),
        y: Math.floor(Math.random() * (canvasHeight - 20)) + 60,
        value: Math.floor(Math.random() * 5) + 1,
        id: Date.now()
      };
      io.emit('update-game', { players: connectedPlayers, item });
    }
  });

  socket.on('disconnect', () => {
    connectedPlayers = connectedPlayers.filter(p => p.id !== socket.id);
    io.emit('remove-player', socket.id);
  });
});

module.exports = app;