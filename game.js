// 游戏配置
const CONFIG = {
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 600,
    PLAYER_SPEED: 4,
    ENEMY_SPEED: 2,
    BULLET_SPEED: 8,
    PLAYER_BULLET_SPEED: 10,
    TANK_SIZE: 40,
    BULLET_SIZE: 6,
    ENEMY_COUNT: 3,
    ENEMY_SPAWN_DELAY: 2000
};

// 游戏状态
let canvas, ctx;
let playerTank;
let enemyTanks = [];
let bullets = [];
let playerScore = 0;
let enemyScore = 0;
let gameRunning = true;
let keys = {};
let lastEnemySpawn = 0;

// 玩家坦克类
class PlayerTank {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = CONFIG.TANK_SIZE;
        this.color = '#00ff88';
        this.direction = 'up';
        this.speed = CONFIG.PLAYER_SPEED;
        this.lastShot = 0;
        this.shotCooldown = 250;
        this.hp = 3;
        this.maxHp = 3;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.size / 2, this.y + this.size / 2);

        // 根据方向旋转
        let angle = 0;
        switch(this.direction) {
            case 'up': angle = 0; break;
            case 'down': angle = Math.PI; break;
            case 'left': angle = -Math.PI / 2; break;
            case 'right': angle = Math.PI / 2; break;
        }
        ctx.rotate(angle);

        // 绘制坦克身体
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2 + 5, -this.size / 2 + 5, this.size - 10, this.size - 10);

        // 绘制炮塔
        ctx.fillStyle = '#00cc6a';
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 4, 0, Math.PI * 2);
        ctx.fill();

        // 绘制炮管
        ctx.fillStyle = '#00ff88';
        ctx.fillRect(-3, -this.size / 2 - 10, 6, this.size / 2 + 10);

        ctx.restore();

        // 绘制血条
        this.drawHealthBar();
    }

    drawHealthBar() {
        const barWidth = this.size;
        const barHeight = 5;
        const barX = this.x;
        const barY = this.y - 10;

        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        ctx.fillStyle = this.hp > 1 ? '#00ff88' : '#ff6b6b';
        ctx.fillRect(barX, barY, barWidth * (this.hp / this.maxHp), barHeight);
    }

    move() {
        let newX = this.x;
        let newY = this.y;

        if (keys['ArrowUp'] || keys['KeyW']) {
            newY -= this.speed;
            this.direction = 'up';
        }
        if (keys['ArrowDown'] || keys['KeyS']) {
            newY += this.speed;
            this.direction = 'down';
        }
        if (keys['ArrowLeft'] || keys['KeyA']) {
            newX -= this.speed;
            this.direction = 'left';
        }
        if (keys['ArrowRight'] || keys['KeyD']) {
            newX += this.speed;
            this.direction = 'right';
        }

        // 边界检测
        if (newX >= 0 && newX <= CONFIG.CANVAS_WIDTH - this.size) {
            this.x = newX;
        }
        if (newY >= 0 && newY <= CONFIG.CANVAS_HEIGHT - this.size) {
            this.y = newY;
        }
    }

    shoot() {
        const now = Date.now();
        if (now - this.lastShot > this.shotCooldown) {
            let bulletX = this.x + this.size / 2 - CONFIG.BULLET_SIZE / 2;
            let bulletY = this.y + this.size / 2 - CONFIG.BULLET_SIZE / 2;
            let vx = 0, vy = 0;

            switch(this.direction) {
                case 'up': vy = -CONFIG.PLAYER_BULLET_SPEED; bulletY = this.y - 10; break;
                case 'down': vy = CONFIG.PLAYER_BULLET_SPEED; bulletY = this.y + this.size + 5; break;
                case 'left': vx = -CONFIG.PLAYER_BULLET_SPEED; bulletX = this.x - 10; break;
                case 'right': vx = CONFIG.PLAYER_BULLET_SPEED; bulletX = this.x + this.size + 5; break;
            }

            bullets.push(new Bullet(bulletX, bulletY, vx, vy, 'player'));
            this.lastShot = now;
        }
    }

    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.size,
            height: this.size
        };
    }
}

// 敌人坦克类
class EnemyTank {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = CONFIG.TANK_SIZE;
        this.color = '#ff6b6b';
        this.direction = Math.floor(Math.random() * 4);
        this.speed = CONFIG.ENEMY_SPEED;
        this.lastShot = 0;
        this.shotCooldown = 1500 + Math.random() * 1000;
        this.lastDirectionChange = 0;
        this.directionChangeInterval = 1000 + Math.random() * 2000;
        this.hp = 2;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.size / 2, this.y + this.size / 2);

        let angle = 0;
        switch(this.direction) {
            case 0: angle = 0; break;     // up
            case 1: angle = Math.PI; break; // down
            case 2: angle = -Math.PI / 2; break; // left
            case 3: angle = Math.PI / 2; break; // right
        }
        ctx.rotate(angle);

        // 绘制坦克身体
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2 + 5, -this.size / 2 + 5, this.size - 10, this.size - 10);

        // 绘制炮塔
        ctx.fillStyle = '#ff4757';
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 4, 0, Math.PI * 2);
        ctx.fill();

        // 绘制炮管
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(-3, -this.size / 2 - 10, 6, this.size / 2 + 10);

        ctx.restore();

        // 绘制血条
        ctx.fillStyle = '#333';
        ctx.fillRect(this.x, this.y - 10, this.size, 5);
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(this.x, this.y - 10, this.size * (this.hp / 2), 5);
    }

    update() {
        const now = Date.now();

        // 改变方向
        if (now - this.lastDirectionChange > this.directionChangeInterval) {
            this.direction = Math.floor(Math.random() * 4);
            this.lastDirectionChange = now;
            this.directionChangeInterval = 1000 + Math.random() * 2000;
        }

        // 移动
        switch(this.direction) {
            case 0: this.y -= this.speed; break;
            case 1: this.y += this.speed; break;
            case 2: this.x -= this.speed; break;
            case 3: this.x += this.speed; break;
        }

        // 边界反弹
        if (this.x < 0 || this.x > CONFIG.CANVAS_WIDTH - this.size ||
            this.y < 0 || this.y > CONFIG.CANVAS_HEIGHT - this.size) {
            this.direction = Math.floor(Math.random() * 4);
            this.x = Math.max(0, Math.min(this.x, CONFIG.CANVAS_WIDTH - this.size));
            this.y = Math.max(0, Math.min(this.y, CONFIG.CANVAS_HEIGHT - this.size));
        }

        // 发射子弹
        if (now - this.lastShot > this.shotCooldown) {
            let bulletX = this.x + this.size / 2 - CONFIG.BULLET_SIZE / 2;
            let bulletY = this.y + this.size / 2 - CONFIG.BULLET_SIZE / 2;
            let vx = 0, vy = 0;

            switch(this.direction) {
                case 0: vy = -CONFIG.BULLET_SPEED; bulletY = this.y - 10; break;
                case 1: vy = CONFIG.BULLET_SPEED; bulletY = this.y + this.size + 5; break;
                case 2: vx = -CONFIG.BULLET_SPEED; bulletX = this.x - 10; break;
                case 3: vx = CONFIG.BULLET_SPEED; bulletX = this.x + this.size + 5; break;
            }

            bullets.push(new Bullet(bulletX, bulletY, vx, vy, 'enemy'));
            this.lastShot = now;
        }
    }

    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.size,
            height: this.size
        };
    }
}

// 子弹类
class Bullet {
    constructor(x, y, vx, vy, owner) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = CONFIG.BULLET_SIZE;
        this.owner = owner;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x + this.size / 2, this.y + this.size / 2, this.size / 2, 0, Math.PI * 2);
        ctx.fillStyle = this.owner === 'player' ? '#ffff00' : '#ff0000';
        ctx.fill();

        // 发光效果
        ctx.shadowColor = this.owner === 'player' ? '#ffff00' : '#ff0000';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
    }

    isOutOfBounds() {
        return this.x < 0 || this.x > CONFIG.CANVAS_WIDTH ||
               this.y < 0 || this.y > CONFIG.CANVAS_HEIGHT;
    }

    getRect() {
        return {
            x: this.x,
            y: this.y,
            width: this.size,
            height: this.size
        };
    }
}

// 碰撞检测
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 生成敌人
function spawnEnemy() {
    const x = Math.random() * (CONFIG.CANVAS_WIDTH - CONFIG.TANK_SIZE);
    const y = Math.random() > 0.5 ? -CONFIG.TANK_SIZE : CONFIG.CANVAS_HEIGHT;
    enemyTanks.push(new EnemyTank(x, y));
}

// 绘制背景网格
function drawBackground() {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    // 网格线
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.1)';
    ctx.lineWidth = 1;

    for (let x = 0; x <= CONFIG.CANVAS_WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CONFIG.CANVAS_HEIGHT);
        ctx.stroke();
    }

    for (let y = 0; y <= CONFIG.CANVAS_HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CONFIG.CANVAS_WIDTH, y);
        ctx.stroke();
    }
}

// 更新分数显示
function updateScore() {
    document.getElementById('playerScore').textContent = playerScore;
    document.getElementById('enemyScore').textContent = enemyScore;
}

// 显示游戏结束
function showGameOver(message) {
    gameRunning = false;
    const gameOverDiv = document.createElement('div');
    gameOverDiv.className = 'game-over';
    gameOverDiv.innerHTML = `
        <h2>${message}</h2>
        <p>玩家得分: ${playerScore} | 敌人得分: ${enemyScore}</p>
        <button onclick="restartGame()">重新开始</button>
    `;
    document.querySelector('.container').appendChild(gameOverDiv);
}

// 重新开始游戏
function restartGame() {
    const gameOverDiv = document.querySelector('.game-over');
    if (gameOverDiv) gameOverDiv.remove();

    playerTank = new PlayerTank(CONFIG.CANVAS_WIDTH / 2 - CONFIG.TANK_SIZE / 2, CONFIG.CANVAS_HEIGHT / 2 - CONFIG.TANK_SIZE / 2);
    enemyTanks = [];
    bullets = [];
    playerScore = 0;
    enemyScore = 0;
    gameRunning = true;
    updateScore();

    // 初始敌人
    for (let i = 0; i < CONFIG.ENEMY_COUNT; i++) {
        setTimeout(() => spawnEnemy(), i * 500);
    }
}

// 游戏主循环
function gameLoop() {
    // 清空画布
    drawBackground();

    if (gameRunning) {
        // 更新玩家
        playerTank.move();
        if (keys['Space']) {
            playerTank.shoot();
        }
        playerTank.draw();

        // 生成敌人
        const now = Date.now();
        if (enemyTanks.length < CONFIG.ENEMY_COUNT && now - lastEnemySpawn > CONFIG.ENEMY_SPAWN_DELAY) {
            spawnEnemy();
            lastEnemySpawn = now;
        }

        // 更新敌人
        enemyTanks.forEach(enemy => {
            enemy.update();
            enemy.draw();
        });

        // 更新子弹
        bullets.forEach(bullet => {
            bullet.update();
            bullet.draw();
        });

        // 碰撞检测 - 子弹击中敌人
        bullets = bullets.filter(bullet => {
            if (bullet.isOutOfBounds()) return false;

            if (bullet.owner === 'player') {
                for (let i = enemyTanks.length - 1; i >= 0; i--) {
                    if (checkCollision(bullet.getRect(), enemyTanks[i].getRect())) {
                        enemyTanks[i].hp--;
                        if (enemyTanks[i].hp <= 0) {
                            enemyTanks.splice(i, 1);
                            playerScore++;
                            updateScore();
                        }
                        return false;
                    }
                }
            } else if (bullet.owner === 'enemy') {
                if (checkCollision(bullet.getRect(), playerTank.getRect())) {
                    playerTank.hp--;
                    if (playerTank.hp <= 0) {
                        enemyScore += 5;
                        updateScore();
                        showGameOver('游戏结束！');
                        return false;
                    }
                    return false;
                }
            }

            return true;
        });

        // 碰撞检测 - 坦克之间的碰撞
        enemyTanks.forEach(enemy => {
            if (checkCollision(playerTank.getRect(), enemy.getRect())) {
                playerTank.hp--;
                enemy.hp--;
                if (playerTank.hp <= 0) {
                    enemyScore += 5;
                    updateScore();
                    showGameOver('游戏结束！');
                }
            }
        });

        // 敌人互相碰撞
        for (let i = 0; i < enemyTanks.length; i++) {
            for (let j = i + 1; j < enemyTanks.length; j++) {
                if (checkCollision(enemyTanks[i].getRect(), enemyTanks[j].getRect())) {
                    enemyTanks[i].direction = (enemyTanks[i].direction + 2) % 4;
                    enemyTanks[j].direction = (enemyTanks[j].direction + 2) % 4;
                }
            }
        }
    }

    requestAnimationFrame(gameLoop);
}

// 初始化游戏
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    canvas.width = CONFIG.CANVAS_WIDTH;
    canvas.height = CONFIG.CANVAS_HEIGHT;

    // 创建玩家坦克
    playerTank = new PlayerTank(CONFIG.CANVAS_WIDTH / 2 - CONFIG.TANK_SIZE / 2, CONFIG.CANVAS_HEIGHT / 2 - CONFIG.TANK_SIZE / 2);

    // 初始敌人
    for (let i = 0; i < CONFIG.ENEMY_COUNT; i++) {
        setTimeout(() => spawnEnemy(), i * 500);
    }

    // 键盘事件
    document.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        if (e.code === 'Space') e.preventDefault();
        if (e.code === 'KeyR') restartGame();
    });

    document.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });

    // 开始游戏循环
    gameLoop();
}

// 页面加载完成后初始化
window.onload = init;