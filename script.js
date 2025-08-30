class SpaceInvaders {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        // ゲーム状態
        this.gameState = 'menu'; // menu, playing, paused, gameOver
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 1;
        
        // プレイヤー
        this.player = {
            x: this.canvas.width / 2 - 25,
            y: this.canvas.height - 60,
            width: 50,
            height: 30,
            speed: 5,
            color: '#00ff41'
        };
        
        // 弾丸配列
        this.bullets = [];
        this.enemyBullets = [];
        
        // インベーダー配列
        this.invaders = [];
        this.invaderDirection = 1;
        this.invaderSpeed = 1;
        this.invaderDropDistance = 20;
        
        // キー入力
        this.keys = {};
        this.lastShotTime = 0;
        this.shotCooldown = 200; // ミリ秒
        
        // アニメーション
        this.animationId = null;
        this.lastTime = 0;
        
        this.initializeElements();
        this.bindEvents();
        this.createInvaders();
        this.gameLoop();
    }
    
    initializeElements() {
        this.scoreElement = document.getElementById('score');
        this.livesElement = document.getElementById('lives');
        this.levelElement = document.getElementById('level');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.restartBtn = document.getElementById('restartBtn');
        this.playAgainBtn = document.getElementById('playAgainBtn');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        this.pauseScreen = document.getElementById('pauseScreen');
        this.finalScoreElement = document.getElementById('finalScore');
    }
    
    bindEvents() {
        // キーボードイベント
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            
            if (e.code === 'KeyP') {
                e.preventDefault();
                this.togglePause();
            }
            
            if (e.code === 'Space') {
                e.preventDefault();
                this.shoot();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // ボタンイベント
        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        this.playAgainBtn.addEventListener('click', () => this.restartGame());
        
        // タッチイベント（モバイル対応）
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            
            if (x < this.canvas.width / 2) {
                this.keys['ArrowLeft'] = true;
            } else {
                this.keys['ArrowRight'] = true;
            }
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.keys['ArrowLeft'] = false;
            this.keys['ArrowRight'] = false;
            this.shoot();
        });
    }
    
    createInvaders() {
        this.invaders = [];
        const rows = 5;
        const cols = 10;
        const invaderWidth = 40;
        const invaderHeight = 30;
        const spacing = 10;
        const startX = (this.canvas.width - (cols * (invaderWidth + spacing))) / 2;
        const startY = 50;
        
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                this.invaders.push({
                    x: startX + col * (invaderWidth + spacing),
                    y: startY + row * (invaderHeight + spacing),
                    width: invaderWidth,
                    height: invaderHeight,
                    alive: true,
                    type: row < 2 ? 'small' : row < 4 ? 'medium' : 'large',
                    points: row < 2 ? 30 : row < 4 ? 20 : 10
                });
            }
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;
        this.gameOverScreen.classList.add('hidden');
        this.pauseScreen.classList.add('hidden');
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.pauseScreen.classList.remove('hidden');
            this.pauseBtn.textContent = '再開';
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.pauseScreen.classList.add('hidden');
            this.pauseBtn.textContent = '一時停止';
        }
    }
    
    restartGame() {
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 1;
        this.bullets = [];
        this.enemyBullets = [];
        this.player.x = this.canvas.width / 2 - 25;
        this.createInvaders();
        this.updateUI();
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;
        this.gameOverScreen.classList.add('hidden');
        this.pauseScreen.classList.add('hidden');
    }
    
    shoot() {
        if (this.gameState !== 'playing') return;
        
        const currentTime = Date.now();
        if (currentTime - this.lastShotTime < this.shotCooldown) return;
        
        this.bullets.push({
            x: this.player.x + this.player.width / 2 - 2,
            y: this.player.y,
            width: 4,
            height: 10,
            speed: 7,
            color: '#ffff00'
        });
        
        this.lastShotTime = currentTime;
        this.playSound('shoot');
    }
    
    enemyShoot() {
        if (Math.random() < 0.002 * this.gameSpeed) {
            const aliveInvaders = this.invaders.filter(inv => inv.alive);
            if (aliveInvaders.length > 0) {
                const shooter = aliveInvaders[Math.floor(Math.random() * aliveInvaders.length)];
                this.enemyBullets.push({
                    x: shooter.x + shooter.width / 2 - 2,
                    y: shooter.y + shooter.height,
                    width: 4,
                    height: 10,
                    speed: 3,
                    color: '#ff4444'
                });
            }
        }
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        // プレイヤー移動
        if (this.keys['ArrowLeft'] && this.player.x > 0) {
            this.player.x -= this.player.speed;
        }
        if (this.keys['ArrowRight'] && this.player.x < this.canvas.width - this.player.width) {
            this.player.x += this.player.speed;
        }
        
        // 弾丸更新
        this.bullets = this.bullets.filter(bullet => {
            bullet.y -= bullet.speed;
            return bullet.y > -bullet.height;
        });
        
        this.enemyBullets = this.enemyBullets.filter(bullet => {
            bullet.y += bullet.speed;
            return bullet.y < this.canvas.height;
        });
        
        // インベーダー移動
        this.updateInvaders();
        
        // 敵の射撃
        this.enemyShoot();
        
        // 衝突判定
        this.checkCollisions();
        
        // レベルクリア判定
        if (this.invaders.filter(inv => inv.alive).length === 0) {
            this.nextLevel();
        }
    }
    
    updateInvaders() {
        const aliveInvaders = this.invaders.filter(inv => inv.alive);
        if (aliveInvaders.length === 0) return;
        
        let shouldDrop = false;
        
        // 端に到達したかチェック
        for (let invader of aliveInvaders) {
            if ((this.invaderDirection > 0 && invader.x + invader.width >= this.canvas.width) ||
                (this.invaderDirection < 0 && invader.x <= 0)) {
                shouldDrop = true;
                break;
            }
        }
        
        if (shouldDrop) {
            this.invaderDirection *= -1;
            for (let invader of this.invaders) {
                if (invader.alive) {
                    invader.y += this.invaderDropDistance;
                }
            }
        } else {
            for (let invader of this.invaders) {
                if (invader.alive) {
                    invader.x += this.invaderDirection * this.invaderSpeed * this.gameSpeed;
                }
            }
        }
        
        // インベーダーがプレイヤーに到達したかチェック
        for (let invader of aliveInvaders) {
            if (invader.y + invader.height >= this.player.y) {
                this.gameOver();
                return;
            }
        }
    }
    
    checkCollisions() {
        // プレイヤーの弾丸とインベーダーの衝突
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            for (let j = 0; j < this.invaders.length; j++) {
                const invader = this.invaders[j];
                if (invader.alive && this.isColliding(bullet, invader)) {
                    this.bullets.splice(i, 1);
                    invader.alive = false;
                    this.score += invader.points;
                    this.playSound('hit');
                    break;
                }
            }
        }
        
        // 敵の弾丸とプレイヤーの衝突
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            if (this.isColliding(bullet, this.player)) {
                this.enemyBullets.splice(i, 1);
                this.lives--;
                this.playSound('playerHit');
                
                if (this.lives <= 0) {
                    this.gameOver();
                } else {
                    // 短時間の無敵時間
                    this.player.invulnerable = true;
                    setTimeout(() => {
                        this.player.invulnerable = false;
                    }, 1000);
                }
                break;
            }
        }
        
        this.updateUI();
    }
    
    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    nextLevel() {
        this.level++;
        this.gameSpeed += 0.2;
        this.createInvaders();
        this.bullets = [];
        this.enemyBullets = [];
        this.playSound('levelUp');
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        this.finalScoreElement.textContent = this.score;
        this.gameOverScreen.classList.remove('hidden');
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.playSound('gameOver');
    }
    
    draw() {
        // 画面クリア
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 星空背景
        this.drawStars();
        
        if (this.gameState === 'menu') {
            this.drawMenu();
            return;
        }
        
        // プレイヤー描画
        this.drawPlayer();
        
        // インベーダー描画
        this.drawInvaders();
        
        // 弾丸描画
        this.drawBullets();
    }
    
    drawStars() {
        this.ctx.fillStyle = '#fff';
        for (let i = 0; i < 50; i++) {
            const x = (i * 37) % this.canvas.width;
            const y = (i * 73) % this.canvas.height;
            this.ctx.fillRect(x, y, 1, 1);
        }
    }
    
    drawMenu() {
        this.ctx.fillStyle = '#00ff41';
        this.ctx.font = '48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('SPACE INVADERS', this.canvas.width / 2, this.canvas.height / 2 - 50);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Arial';
        this.ctx.fillText('ゲーム開始ボタンを押してください', this.canvas.width / 2, this.canvas.height / 2 + 50);
    }
    
    drawPlayer() {
        this.ctx.fillStyle = this.player.invulnerable && Math.floor(Date.now() / 100) % 2 ? 
                            'rgba(0, 255, 65, 0.5)' : this.player.color;
        
        // プレイヤーの形状（三角形）
        this.ctx.beginPath();
        this.ctx.moveTo(this.player.x + this.player.width / 2, this.player.y);
        this.ctx.lineTo(this.player.x, this.player.y + this.player.height);
        this.ctx.lineTo(this.player.x + this.player.width, this.player.y + this.player.height);
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    drawInvaders() {
        for (let invader of this.invaders) {
            if (!invader.alive) continue;
            
            // インベーダーの色を種類によって変更
            switch (invader.type) {
                case 'small':
                    this.ctx.fillStyle = '#ff4444';
                    break;
                case 'medium':
                    this.ctx.fillStyle = '#ffaa00';
                    break;
                case 'large':
                    this.ctx.fillStyle = '#00aaff';
                    break;
            }
            
            // シンプルな矩形でインベーダーを描画
            this.ctx.fillRect(invader.x, invader.y, invader.width, invader.height);
            
            // 目を描画
            this.ctx.fillStyle = '#000';
            this.ctx.fillRect(invader.x + 8, invader.y + 8, 6, 6);
            this.ctx.fillRect(invader.x + 26, invader.y + 8, 6, 6);
        }
    }
    
    drawBullets() {
        // プレイヤーの弾丸
        this.ctx.fillStyle = '#ffff00';
        for (let bullet of this.bullets) {
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        }
        
        // 敵の弾丸
        this.ctx.fillStyle = '#ff4444';
        for (let bullet of this.enemyBullets) {
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        }
    }
    
    updateUI() {
        this.scoreElement.textContent = this.score;
        this.livesElement.textContent = this.lives;
        this.levelElement.textContent = this.level;
    }
    
    playSound(type) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            switch (type) {
                case 'shoot':
                    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.1);
                    break;
                case 'hit':
                    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(100, audioContext.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.2);
                    break;
                case 'playerHit':
                    oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(50, audioContext.currentTime + 0.3);
                    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.3);
                    break;
                case 'levelUp':
                    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
                    oscillator.frequency.setValueAtTime(1200, audioContext.currentTime + 0.4);
                    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.5);
                    break;
                case 'gameOver':
                    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(200, audioContext.currentTime + 0.5);
                    oscillator.frequency.setValueAtTime(100, audioContext.currentTime + 1);
                    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 1);
                    break;
            }
        } catch (error) {
            console.log('音声再生に失敗しました:', error);
        }
    }
    
    gameLoop() {
        this.update();
        this.draw();
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }
}

// ゲーム初期化
document.addEventListener('DOMContentLoaded', () => {
    const game = new SpaceInvaders();
});
