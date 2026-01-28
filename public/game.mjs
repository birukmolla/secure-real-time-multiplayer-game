import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-canvas');
const context = canvas.getContext('2d');

let currPlayer;
let item;
let allPlayers = [];

socket.on('init', ({ id, players, item: serverItem }) => {
  // Initialize current player
  const playerInfo = players.find(p => p.id === id);
  currPlayer = new Player(playerInfo);
  
  // Initialize item
  item = new Collectible(serverItem);
  
  allPlayers = players;

  // Start the draw loop
  window.requestAnimationFrame(draw);
});

socket.on('update-game', ({ players, item: serverItem }) => {
  allPlayers = players;
  item = new Collectible(serverItem);
  
  // Update local player object state from server
  const me = players.find(p => p.id === currPlayer.id);
  if (me) {
    currPlayer.score = me.score;
  }
});

socket.on('remove-player', (id) => {
  allPlayers = allPlayers.filter(p => p.id !== id);
});

// Capture Keyboard Input (Test 8 & 9)
window.addEventListener('keydown', (e) => {
  const dirMap = {
    'w': 'up', 'ArrowUp': 'up',
    's': 'down', 'ArrowDown': 'down',
    'a': 'left', 'ArrowLeft': 'left',
    'd': 'right', 'ArrowRight': 'right'
  };

  const direction = dirMap[e.key];
  if (direction) {
    currPlayer.movePlayer(direction, 10);
    
    // Boundary checks
    currPlayer.x = Math.max(0, Math.min(currPlayer.x, canvas.width - 30));
    currPlayer.y = Math.max(60, Math.min(currPlayer.y, canvas.height - 30));

    // Collision Check (Test 12 & 13)
    if (currPlayer.collision(item)) {
      socket.emit('item-collected');
    }

    // Sync Movement (Test 14)
    socket.emit('update-player', currPlayer);
  }
});

function draw() {
  // Clear Canvas
  context.fillStyle = '#222';
  context.fillRect(0, 0, canvas.width, canvas.height);

  // Draw Header Area
  context.fillStyle = '#444';
  context.fillRect(0, 0, canvas.width, 60);
  context.fillStyle = 'white';
  context.font = '18px "Press Start 2P"';
  context.fillText('Controls: WASD/Arrows', 10, 35);
  
  // Display Rank (Test 10 & 11)
  if (currPlayer) {
    const rankText = currPlayer.calculateRank(allPlayers);
    context.fillText(rankText, canvas.width - 200, 35);
  }

  // Draw Collectible (Test 6)
  if (item) {
    context.fillStyle = 'gold';
    context.beginPath();
    context.arc(item.x + 10, item.y + 10, 10, 0, Math.PI * 2);
    context.fill();
  }

  // Draw Players (Test 3)
  allPlayers.forEach(p => {
    context.fillStyle = (p.id === currPlayer.id) ? '#00ff00' : '#ff0000';
    context.fillRect(p.x, p.y, 30, 30);
  });

  window.requestAnimationFrame(draw);
}