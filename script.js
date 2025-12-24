// Game State
    const gameState = {
      running: false,
      score: 0,
      highScore: localStorage.getItem('highScore') || 0,
      gameSpeed: 2000, // ms for obstacle to cross screen
      obstacleSpawnRate: 1500,
      isJumping: false,
      combo: 0,
      obstaclesPassed: 0
    };

    // Obstacle types
    const obstacles = ['🌵', '🪨', '🔥', '😒', '👽', '😁', '⚡', '💀', '🦴', '🌲'];

    // DOM Elements
    const player = document.getElementById('player');
    const startScreen = document.getElementById('startScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const jumpIndicator = document.getElementById('jumpIndicator');
    const gameContainer = document.querySelector('.game-container');
    const comboDisplay = document.getElementById('comboDisplay');

    // Load high score
    document.getElementById('highScore').textContent = gameState.highScore;

    // Jump function
    function jump() {
      if (gameState.isJumping || !gameState.running) return;
      
      gameState.isJumping = true;
      player.classList.add('jumping');
      
      // Play jump sound
      playSound(4070, 0.1);
      
      setTimeout(() => {
        gameState.isJumping = false;
        player.classList.remove('jumping');
      }, 600);
    }

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowUp' || e.code === 'Space') {
        e.preventDefault();
        jump();
      }
    });

    // Mobile jump button
    document.getElementById('jumpButton').addEventListener('click', jump);
    document.getElementById('jumpButton').addEventListener('touchstart', (e) => {
      e.preventDefault();
      jump();
    });

    // Sound effects
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    function playSound(frequency, duration, type = 'sine') {
      try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
      } catch (e) {
        console.log('Audio not supported');
      }
    }

    function playGameOverSound() {
      playSound(200, 0.2, 'sawtooth');
      setTimeout(() => playSound(150, 0.3, 'sawtooth'), 100);
    }

    function playScoreSound() {
      playSound(600, 0.05);
      setTimeout(() => playSound(800, 0.05), 30);
    }

    // Spawn obstacle
    function spawnObstacle() {
      if (!gameState.running) return;
      
      const obstacle = document.createElement('div');
      obstacle.className = 'obstacle';
      obstacle.textContent = obstacles[Math.floor(Math.random() * obstacles.length)];
      
      const animationDuration = gameState.gameSpeed;
      obstacle.style.animationDuration = animationDuration + 'ms';
      
      gameContainer.appendChild(obstacle);
      
      // Check for collision
      const checkCollision = setInterval(() => {
        if (!gameState.running) {
          clearInterval(checkCollision);
          return;
        }
        
        const playerRect = player.getBoundingClientRect();
        const obstacleRect = obstacle.getBoundingClientRect();
        
        // Reduce hitbox size for more forgiving collision (20px margin on each side)
        const playerHitbox = {
          left: playerRect.left + 15,
          right: playerRect.right - 15,
          top: playerRect.top + 15,
          bottom: playerRect.bottom - 10
        };
        
        const obstacleHitbox = {
          left: obstacleRect.left + 10,
          right: obstacleRect.right - 10,
          top: obstacleRect.top + 10,
          bottom: obstacleRect.bottom - 5
        };
        
        // Collision detection with smaller hitboxes
        if (
          playerHitbox.left < obstacleHitbox.right &&
          playerHitbox.right > obstacleHitbox.left &&
          playerHitbox.bottom > obstacleHitbox.top &&
          playerHitbox.top < obstacleHitbox.bottom
        ) {
          // GAME OVER!
          gameOver();
          clearInterval(checkCollision);
        }
        
        // Check if obstacle is passed
        if (obstacleRect.right < playerRect.left && !obstacle.dataset.passed) {
          obstacle.dataset.passed = 'true';
          gameState.score += 10;
          gameState.obstaclesPassed++;
          gameState.combo++;
          updateScore();
          playScoreSound();
          
          // Show combo
          if (gameState.combo >= 5) {
            comboDisplay.classList.add('show');
            document.getElementById('comboCount').textContent = gameState.combo;
          }
        }
      }, 10);
      
      // Remove obstacle after animation
      setTimeout(() => {
        clearInterval(checkCollision);
        if (obstacle.parentNode) {
          obstacle.remove();
        }
      }, animationDuration + 100);
    }

    // Update score
    function updateScore() {
      document.getElementById('score').textContent = gameState.score;
    }

    // Start game
    let gameLoop;
    let difficultyLoop;

    function startGame() {
      // Reset audio context
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }

      // Reset state
      gameState.running = true;
      gameState.score = 0;
      gameState.combo = 0;
      gameState.obstaclesPassed = 0;
      gameState.gameSpeed = 2000;
      gameState.obstacleSpawnRate = 1500;
      gameState.isJumping = false;
      
      // Update UI
      startScreen.classList.add('hidden');
      gameOverScreen.classList.add('hidden');
      scoreDisplay.classList.remove('hidden');
      jumpIndicator.classList.remove('hidden');
      player.classList.remove('hidden');
      comboDisplay.classList.remove('show');
      
      // Clear existing obstacles
      document.querySelectorAll('.obstacle').forEach(o => o.remove());
      
      updateScore();
      
      // Start spawning obstacles
      gameLoop = setInterval(() => {
        spawnObstacle();
      }, gameState.obstacleSpawnRate);
      
      // Increase difficulty over time
      difficultyLoop = setInterval(() => {
        if (gameState.gameSpeed > 1200) {
          gameState.gameSpeed -= 50;
        }
        if (gameState.obstacleSpawnRate > 800) {
          gameState.obstacleSpawnRate -= 50;
          clearInterval(gameLoop);
          gameLoop = setInterval(() => {
            spawnObstacle();
          }, gameState.obstacleSpawnRate);
        }
      }, 3000);
      
      // Hide jump indicator after 3 seconds
      setTimeout(() => {
        jumpIndicator.classList.add('hidden');
      }, 3000);
    }

    // Game over
    function gameOver() {
      gameState.running = false;
      
      // Clear intervals
      clearInterval(gameLoop);
      clearInterval(difficultyLoop);
      
      // Play sound
      playGameOverSound();
      
      // Update high score
      if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('highScore', gameState.highScore);
      }
      
      // Hide game UI
      scoreDisplay.classList.add('hidden');
      jumpIndicator.classList.add('hidden');
      player.classList.add('hidden');
      comboDisplay.classList.remove('show');
      
      // Update game over screen
      document.getElementById('finalScore').textContent = gameState.score;
      document.getElementById('highScore').textContent = gameState.highScore;
      
      // Show message based on score
      let message = '';
      if (gameState.score >= 500) {
        message = '🏆 LEGENDARY RUNNER! 🏆';
      } else if (gameState.score >= 300) {
        message = '⭐ AMAZING! ⭐';
      } else if (gameState.score >= 150) {
        message = '🎯 GREAT JOB! 🎯';
      } else if (gameState.score >= 50) {
        message = '👍 E BE LIKE SAY U DON DEY GET SENSE SMALL! 👍';
      } else {
        message = '🙆 YOU NO SABI ANYTHING! 🙆';
      }
      document.getElementById('gameOverMessage').textContent = message;
      
      // Show game over screen
      gameOverScreen.classList.remove('hidden');
    }

    // Event listeners
    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('restartButton').addEventListener('click', startGame);

    // Prevent space bar from scrolling
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
      }
    });
  