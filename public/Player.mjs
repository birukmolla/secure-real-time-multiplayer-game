class Player {
  constructor({x, y, score = 0, id}) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
    this.speed = 5;
    this.width = 30; // Define avatar size
    this.height = 30;
  }

  movePlayer(dir, speed) {
    if (dir === 'up') this.y -= speed;
    if (dir === 'down') this.y += speed;
    if (dir === 'left') this.x -= speed;
    if (dir === 'right') this.x += speed;
  }

  collision(item) {
    // Check for intersection between player and item
    return (
      this.x < item.x + item.width &&
      this.x + this.width > item.x &&
      this.y < item.y + item.height &&
      this.y + this.height > item.y
    );
  }

  calculateRank(arr) {
    const totalPlayers = arr.length;
    // Sort players by score descending
    const sorted = arr.sort((a, b) => b.score - a.score);
    const currentRanking = sorted.findIndex(p => p.id === this.id) + 1;
    
    return `Rank: ${currentRanking}/${totalPlayers}`;
  }
}

export default Player;