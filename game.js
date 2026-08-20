/**
 * ============================================================================
 * SPACE DEFENDER - Retro 8-Bit Space Invaders Web Game
 * Technical Stack: Vanilla JavaScript, HTML5 Canvas, Web Audio API, CSS3
 * ============================================================================
 */

(function () {
  'use strict';

  /* --------------------------------------------------------------------------
   * 1. 常數與遊戲狀態定義 (Constants & Game States)
   * -------------------------------------------------------------------------- */
  const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_CLEAR: 'level_clear',
    GAME_OVER: 'game_over'
  };

  const VIRTUAL_WIDTH = 960;
  const VIRTUAL_HEIGHT = 600;

  // 玩家活動區域限制 (Y 軸限制在底部 480 ~ 560 範圍)
  const PLAYER_MIN_Y = 480;
  const PLAYER_MAX_Y = 560;
  const DEFENSE_LINE_Y = 510; // 敵人觸碰此高度即判定失守

  const STORAGE_KEYS = {
    HIGH_SCORE: 'spaceDefenderHighScore',
    SOUND_ENABLED: 'spaceDefenderSoundEnabled'
  };

  /* --------------------------------------------------------------------------
   * 2. Web Audio API 音效合成模組 (Sound Controller)
   * -------------------------------------------------------------------------- */
  class SoundController {
    constructor() {
      this.ctx = null;
      this.isMuted = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED) === 'false';
    }

    init() {
      if (!this.ctx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggleMute() {
      this.isMuted = !this.isMuted;
      localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, (!this.isMuted).toString());
      return this.isMuted;
    }

    // 玩家射擊音效：短促高頻下降雷射 (Pew Pew)
    playShoot() {
      if (this.isMuted) return;
      this.init();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.12);
    }

    // 敵人爆炸音效：8-Bit 像素白噪音爆炸 (Noise Explosion)
    playExplosion() {
      if (this.isMuted) return;
      this.init();
      if (!this.ctx) return;

      const duration = 0.25;
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
      filter.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + duration);

      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      whiteNoise.start(now);
    }

    // 玩家受傷音效：低頻鋸齒波失真撞擊 (Player Hit)
    playPlayerHit() {
      if (this.isMuted) return;
      this.init();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(60, now + 0.35);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.35);
    }

    // 過關音效：8-Bit 勝利琶音 (Level Clear)
    playLevelClear() {
      if (this.isMuted) return;
      this.init();
      if (!this.ctx) return;

      const notes = [440, 554.37, 659.25, 880];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.25, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.16);
      });
    }

    // 遊戲結束音效：沉重低音降調 (Game Over)
    playGameOver() {
      if (this.isMuted) return;
      this.init();
      if (!this.ctx) return;

      const chords = [350, 311, 261, 196];
      const now = this.ctx.currentTime;
      chords.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + idx * 0.2);
        gain.gain.setValueAtTime(0.3, now + idx * 0.2);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.2 + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.2);
        osc.stop(now + idx * 0.2 + 0.28);
      });
    }
  }

  /* --------------------------------------------------------------------------
   * 3. 像素精靈圖陣列與繪圖模組 (Pixel Art Sprites)
   * -------------------------------------------------------------------------- */
  const Sprites = {
    // 玩家戰機 (Pixel Art Matrix)
    player: {
      colors: {
        '1': '#ffffff', // 機翼高光與座艙
        '2': '#00f0ff', // 機身科技青藍
        '3': '#2a44ff', // 機身深藍
        '4': '#ff3366', // 推進翼尖紅
        '5': '#ffdd00'  // 引擎火焰黃
      },
      grid: [
        '.....1.....',
        '....111....',
        '....121....',
        '...22222...',
        '...22122...',
        '..2222222..',
        '..3222223..',
        '.332222233.',
        '.432222234.',
        '44333333344',
        '4.35.5.53.4',
        '..55.5.55..'
      ]
    },

    // 外星敵人第 1 排 (Top 40 pts - Gold & Red Commander)
    alien1: {
      colors: { '1': '#ffd700', '2': '#ff3366', '3': '#ffffff' },
      frames: [
        [
          '..111111..',
          '.11111111.',
          '1131111311',
          '1111111111',
          '..222222..',
          '.1.2222.1.',
          '1..2..2..1',
          '.1......1.'
        ],
        [
          '..111111..',
          '.11111111.',
          '1131111311',
          '1111111111',
          '..222222..',
          '.1.2222.1.',
          '..12..21..',
          '1........1'
        ]
      ]
    },

    // 外星敵人第 2 排 (30 pts - Cyan Striker)
    alien2: {
      colors: { '1': '#00f0ff', '2': '#0088cc', '3': '#ffffff' },
      frames: [
        [
          '.11....11.',
          '..11..11..',
          '.11111111.',
          '1131111311',
          '1111111111',
          '.11111111.',
          '.1..22..1.',
          '1........1'
        ],
        [
          '.11....11.',
          '1.11..11.1',
          '1111111111',
          '1131111311',
          '1111111111',
          '.11111111.',
          '..1.22.1..',
          '.1......1.'
        ]
      ]
    },

    // 外星敵人第 3 排 (20 pts - Magenta Cruiser)
    alien3: {
      colors: { '1': '#ff00aa', '2': '#990066', '3': '#ffffff' },
      frames: [
        [
          '...1111...',
          '.11111111.',
          '1111111111',
          '1131111311',
          '1111111111',
          '..112211..',
          '.11....11.',
          '..1....1..'
        ],
        [
          '...1111...',
          '.11111111.',
          '1111111111',
          '1131111311',
          '1111111111',
          '..112211..',
          '.1......1.',
          '1........1'
        ]
      ]
    },

    // 外星敵人第 4 排 (Bottom 10 pts - Green Scout)
    alien4: {
      colors: { '1': '#39ff14', '2': '#1b8a0a', '3': '#ffffff' },
      frames: [
        [
          '..11..11..',
          '.11111111.',
          '1111111111',
          '1131111311',
          '1111111111',
          '.1.1111.1.',
          '1..1..1..1',
          '.1......1.'
        ],
        [
          '..11..11..',
          '.11111111.',
          '1111111111',
          '1131111311',
          '1111111111',
          '.1.1111.1.',
          '..1....1..',
          '.1.1..1.1.'
        ]
      ]
    }
  };

  /**
   * 繪製像素矩陣到 Canvas
   */
  function drawPixelMatrix(ctx, matrix, x, y, pixelSize, colorMap) {
    for (let r = 0; r < matrix.length; r++) {
      const row = matrix[r];
      for (let c = 0; c < row.length; c++) {
        const char = row[c];
        if (char !== '.' && colorMap[char]) {
          ctx.fillStyle = colorMap[char];
          ctx.fillRect(x + c * pixelSize, y + r * pixelSize, pixelSize, pixelSize);
        }
      }
    }
  }

  /* --------------------------------------------------------------------------
   * 4. 星空背景與粒子系統 (Starfield & Particle System)
   * -------------------------------------------------------------------------- */
  class Starfield {
    constructor(count = 70) {
      this.stars = [];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * VIRTUAL_WIDTH,
          y: Math.random() * VIRTUAL_HEIGHT,
          size: Math.random() < 0.7 ? 1.5 : (Math.random() < 0.9 ? 2.5 : 3.5),
          speed: 15 + Math.random() * 35,
          alpha: 0.3 + Math.random() * 0.7,
          color: Math.random() < 0.3 ? '#88ccff' : (Math.random() < 0.5 ? '#ffccff' : '#ffffff')
        });
      }
    }

    update(dt) {
      for (const star of this.stars) {
        star.y += star.speed * dt;
        if (star.y > VIRTUAL_HEIGHT) {
          star.y = 0;
          star.x = Math.random() * VIRTUAL_WIDTH;
        }
      }
    }

    render(ctx) {
      for (const star of this.stars) {
        ctx.fillStyle = star.color;
        ctx.globalAlpha = star.alpha;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1.0;
    }
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
    }

    createExplosion(x, y, color = '#ff9900', count = 18) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 160;
        const size = Math.random() < 0.5 ? 3 : 4.5;
        const life = 0.18 + Math.random() * 0.18; // 180ms ~ 360ms
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size,
          color,
          maxLife: life,
          life
        });
      }
    }

    createMuzzleFlash(x, y) {
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: x + (Math.random() * 6 - 3),
          y: y - 4,
          vx: (Math.random() - 0.5) * 40,
          vy: -60 - Math.random() * 50,
          size: 3,
          color: '#00ffff',
          maxLife: 0.08,
          life: 0.08
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    render(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1.0;
    }

    clear() {
      this.particles = [];
    }
  }

  /* --------------------------------------------------------------------------
   * 5. 玩家飛船類別 (Player Entity)
   * -------------------------------------------------------------------------- */
  class Player {
    constructor() {
      this.pixelSize = 3.5;
      this.width = 11 * this.pixelSize; // ~38.5px
      this.height = 12 * this.pixelSize; // ~42px
      this.speed = 320; // 像素/秒
      this.x = (VIRTUAL_WIDTH - this.width) / 2;
      this.y = PLAYER_MAX_Y - this.height;
      this.lives = 3;
      this.shootCooldown = 0.18; // 180ms
      this.shootTimer = 0;
      this.invulnerableTimer = 0;
      this.isInvulnerable = false;
    }

    resetPosition() {
      this.x = (VIRTUAL_WIDTH - this.width) / 2;
      this.y = PLAYER_MAX_Y - this.height;
      this.shootTimer = 0;
      this.triggerInvulnerability(1.2);
    }

    triggerInvulnerability(seconds = 1.0) {
      this.isInvulnerable = true;
      this.invulnerableTimer = seconds;
    }

    update(dt, input) {
      // 冷卻計時器
      if (this.shootTimer > 0) {
        this.shootTimer -= dt;
      }

      // 無敵閃爍計時
      if (this.isInvulnerable) {
        this.invulnerableTimer -= dt;
        if (this.invulnerableTimer <= 0) {
          this.isInvulnerable = false;
        }
      }

      // 方向移動
      let dx = 0;
      let dy = 0;

      if (input.isDown('ArrowLeft') || input.isDown('KeyA')) dx -= 1;
      if (input.isDown('ArrowRight') || input.isDown('KeyD')) dx += 1;
      if (input.isDown('ArrowUp') || input.isDown('KeyW')) dy -= 1;
      if (input.isDown('ArrowDown') || input.isDown('KeyS')) dy += 1;

      // 歸一化對角線移動速度
      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      this.x += dx * this.speed * dt;
      this.y += dy * this.speed * dt;

      // 邊界防護限制
      if (this.x < 10) this.x = 10;
      if (this.x + this.width > VIRTUAL_WIDTH - 10) this.x = VIRTUAL_WIDTH - 10 - this.width;
      if (this.y < PLAYER_MIN_Y) this.y = PLAYER_MIN_Y;
      if (this.y > PLAYER_MAX_Y - this.height) this.y = PLAYER_MAX_Y - this.height;
    }

    canShoot(input) {
      return (input.isDown('Space') || input.isDown('touchFire')) && this.shootTimer <= 0;
    }

    shoot() {
      this.shootTimer = this.shootCooldown;
      return {
        x: this.x + this.width / 2 - 2,
        y: this.y - 6,
        width: 4,
        height: 14,
        speed: 580,
        color: '#00f0ff'
      };
    }

    render(ctx) {
      // 無敵時進行閃爍效果 (約每 80ms 切換)
      if (this.isInvulnerable) {
        const flash = Math.floor(this.invulnerableTimer * 12) % 2 === 0;
        if (flash) return;
      }

      drawPixelMatrix(ctx, Sprites.player.grid, this.x, this.y, this.pixelSize, Sprites.player.colors);
    }
  }

  /* --------------------------------------------------------------------------
   * 6. 敵人艦隊與管理類別 (Enemy Fleet Manager)
   * -------------------------------------------------------------------------- */
  class EnemyFleet {
    constructor(level = 1) {
      this.level = level;
      this.enemies = [];
      this.rows = 4;
      this.cols = 9;
      this.pixelSize = 3.2;

      this.baseSpeed = 45 * Math.pow(1.10, level - 1);
      this.currentSpeed = this.baseSpeed;
      this.direction = 1; // 1: 右, -1: 左
      this.stepDownDistance = 16;
      this.animTimer = 0;
      this.animFrame = 0;

      this.shootCooldown = Math.max(0.6, 2.0 * Math.pow(0.90, level - 1));
      this.shootTimer = this.shootCooldown * 0.5;

      this.initFleet();
    }

    initFleet() {
      this.enemies = [];
      const startX = 140;
      const startY = 60;
      const gapX = 68;
      const gapY = 46;

      for (let r = 0; r < this.rows; r++) {
        let type, points, spriteDef;
        if (r === 0) {
          type = 'alien1';
          points = 40;
          spriteDef = Sprites.alien1;
        } else if (r === 1) {
          type = 'alien2';
          points = 30;
          spriteDef = Sprites.alien2;
        } else if (r === 2) {
          type = 'alien3';
          points = 20;
          spriteDef = Sprites.alien3;
        } else {
          type = 'alien4';
          points = 10;
          spriteDef = Sprites.alien4;
        }

        const width = spriteDef.frames[0][0].length * this.pixelSize;
        const height = spriteDef.frames[0].length * this.pixelSize;

        for (let c = 0; c < this.cols; c++) {
          this.enemies.push({
            type,
            row: r,
            col: c,
            x: startX + c * gapX,
            y: startY + r * gapY,
            width,
            height,
            points,
            spriteDef,
            alive: true
          });
        }
      }
    }

    getAliveCount() {
      return this.enemies.filter(e => e.alive).length;
    }

    update(dt) {
      const aliveEnemies = this.enemies.filter(e => e.alive);
      if (aliveEnemies.length === 0) return;

      // 隨著敵人數量減少，速度動態提高
      const totalEnemies = this.rows * this.cols;
      const speedMultiplier = 1 + ((totalEnemies - aliveEnemies.length) / totalEnemies) * 2.2;
      this.currentSpeed = this.baseSpeed * speedMultiplier;

      // 外星人動作雙幀動畫切換
      this.animTimer += dt * (speedMultiplier * 1.5);
      if (this.animTimer >= 0.5) {
        this.animTimer = 0;
        this.animFrame = 1 - this.animFrame;
      }

      // 計算全體水平移動與邊界碰撞
      let shouldStepDown = false;
      const moveStep = this.direction * this.currentSpeed * dt;

      for (const enemy of aliveEnemies) {
        enemy.x += moveStep;
        if (this.direction > 0 && enemy.x + enemy.width >= VIRTUAL_WIDTH - 24) {
          shouldStepDown = true;
        } else if (this.direction < 0 && enemy.x <= 24) {
          shouldStepDown = true;
        }
      }

      if (shouldStepDown) {
        this.direction *= -1;
        for (const enemy of aliveEnemies) {
          enemy.y += this.stepDownDistance;
        }
      }
    }

    // 隨機從最底部的存活敵人發射子彈
    tryShoot(dt) {
      this.shootTimer -= dt;
      if (this.shootTimer <= 0) {
        this.shootTimer = this.shootCooldown * (0.6 + Math.random() * 0.8);

        const aliveEnemies = this.enemies.filter(e => e.alive);
        if (aliveEnemies.length === 0) return null;

        // 整理每一欄最下方的敵人
        const bottomEnemiesByCol = {};
        for (const enemy of aliveEnemies) {
          if (!bottomEnemiesByCol[enemy.col] || bottomEnemiesByCol[enemy.col].row < enemy.row) {
            bottomEnemiesByCol[enemy.col] = enemy;
          }
        }

        const candidateShooters = Object.values(bottomEnemiesByCol);
        if (candidateShooters.length > 0) {
          const shooter = candidateShooters[Math.floor(Math.random() * candidateShooters.length)];
          return {
            x: shooter.x + shooter.width / 2 - 2,
            y: shooter.y + shooter.height,
            width: 4,
            height: 12,
            speed: 240 + this.level * 15,
            color: '#ff3366'
          };
        }
      }
      return null;
    }

    // 檢查是否有敵人入侵到玩家防線
    hasReachedDefenseLine() {
      for (const enemy of this.enemies) {
        if (enemy.alive && enemy.y + enemy.height >= DEFENSE_LINE_Y) {
          return true;
        }
      }
      return false;
    }

    render(ctx) {
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const matrix = enemy.spriteDef.frames[this.animFrame];
        drawPixelMatrix(ctx, matrix, enemy.x, enemy.y, this.pixelSize, enemy.spriteDef.colors);
      }
    }
  }

  /* --------------------------------------------------------------------------
   * 7. 輸入處理模組 (Input Handler - Keyboard & Multi-Touch)
   * -------------------------------------------------------------------------- */
  class InputHandler {
    constructor(soundCtrl) {
      this.keys = {};
      this.soundCtrl = soundCtrl;
      this.isTouchDevice = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      this.forceTouchControls = false;

      this.initKeyboard();
      this.initTouchControls();
      this.updateTouchControlsVisibility();
    }

    isDown(code) {
      return !!this.keys[code];
    }

    initKeyboard() {
      window.addEventListener('keydown', (e) => {
        // 第一時間喚醒 Web Audio
        if (this.soundCtrl) this.soundCtrl.init();

        const handledKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
        if (handledKeys.includes(e.code)) {
          e.preventDefault();
        }
        this.keys[e.code] = true;
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });
    }

    initTouchControls() {
      const touchBtns = document.querySelectorAll('.touch-btn');

      touchBtns.forEach((btn) => {
        const key = btn.getAttribute('data-key');

        const press = (e) => {
          if (e.cancelable) e.preventDefault();
          if (this.soundCtrl) this.soundCtrl.init();
          if (key === 'Space') {
            this.keys['touchFire'] = true;
          } else {
            this.keys[key] = true;
          }
          btn.classList.add('pressed');
        };

        const release = (e) => {
          if (e.cancelable) e.preventDefault();
          if (key === 'Space') {
            this.keys['touchFire'] = false;
          } else {
            this.keys[key] = false;
          }
          btn.classList.remove('pressed');
        };

        // 使用 Pointer Events 提供完整的多點觸控支援
        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
      });
    }

    updateTouchControlsVisibility() {
      const touchControls = document.getElementById('touch-controls');
      if (touchControls) {
        if (this.isTouchDevice || this.forceTouchControls) {
          touchControls.classList.add('visible');
        } else {
          touchControls.classList.remove('visible');
        }
      }
    }

    toggleManualTouchControls() {
      this.forceTouchControls = !this.forceTouchControls;
      this.updateTouchControlsVisibility();
      return this.forceTouchControls;
    }
  }

  /* --------------------------------------------------------------------------
   * 8. 遊戲核心引擎 (Game Engine / Manager)
   * -------------------------------------------------------------------------- */
  class GameManager {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.sound = new SoundController();
      this.input = new InputHandler(this.sound);
      this.starfield = new Starfield(60);
      this.particles = new ParticleSystem();

      this.state = GameState.MENU;
      this.score = 0;
      this.highScore = parseInt(localStorage.getItem(STORAGE_KEYS.HIGH_SCORE) || '0', 10);
      this.level = 1;

      this.player = new Player();
      this.fleet = new EnemyFleet(this.level);
      this.playerBullets = [];
      this.enemyBullets = [];

      this.levelClearTimer = 0;
      this.lastTimestamp = 0;

      this.bindUI();
      this.updateHUD();
    }

    bindUI() {
      // UI DOM 元件
      this.dom = {
        score: document.getElementById('score-display'),
        highScore: document.getElementById('high-score-display'),
        level: document.getElementById('level-display'),
        lives: document.getElementById('lives-display'),
        btnSound: document.getElementById('btn-sound'),
        btnPause: document.getElementById('btn-pause'),
        btnToggleTouch: document.getElementById('btn-toggle-touch'),
        overlayMenu: document.getElementById('overlay-menu'),
        overlayPause: document.getElementById('overlay-pause'),
        overlayLevelClear: document.getElementById('overlay-level-clear'),
        overlayGameOver: document.getElementById('overlay-game-over'),
        levelClearMsg: document.getElementById('level-clear-msg'),
        finalScore: document.getElementById('final-score'),
        finalHighScore: document.getElementById('final-high-score'),
        finalLevel: document.getElementById('final-level'),
        btnDesktopStart: document.getElementById('btn-desktop-start'),
        btnMobileStart: document.getElementById('btn-mobile-start'),
        btnResume: document.getElementById('btn-resume'),
        btnRestartPause: document.getElementById('btn-restart-pause'),
        btnRestart: document.getElementById('btn-restart')
      };

      // 音效切換按鈕
      this.dom.btnSound.textContent = this.sound.isMuted ? '🔇' : '🔊';
      this.dom.btnSound.addEventListener('click', () => {
        const isMuted = this.sound.toggleMute();
        this.dom.btnSound.textContent = isMuted ? '🔇' : '🔊';
      });

      // 暫停按鈕
      this.dom.btnPause.addEventListener('click', () => {
        this.togglePause();
      });

      // 手動切換虛擬搖桿按鈕
      if (this.dom.btnToggleTouch) {
        this.dom.btnToggleTouch.addEventListener('click', () => {
          const visible = this.input.toggleManualTouchControls();
          this.dom.btnToggleTouch.textContent = visible ? '📱 Hide' : '📱 Touch';
        });
      }

      // 開始與重新開始按鈕
      const startAction = () => this.startGame();
      this.dom.btnDesktopStart.addEventListener('click', startAction);
      this.dom.btnMobileStart.addEventListener('click', startAction);
      this.dom.btnResume.addEventListener('click', () => this.togglePause());
      this.dom.btnRestartPause.addEventListener('click', () => this.restartGame());
      this.dom.btnRestart.addEventListener('click', () => this.restartGame());

      // 鍵盤輔助控制 (P 暫停, R 重開, Space 開始)
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyP') {
          if (this.state === GameState.PLAYING || this.state === GameState.PAUSED) {
            this.togglePause();
          }
        } else if (e.code === 'KeyR') {
          if (this.state === GameState.GAME_OVER) {
            this.restartGame();
          }
        } else if (e.code === 'Space') {
          if (this.state === GameState.MENU) {
            this.startGame();
          }
        }
      });
    }

    startGame() {
      this.sound.init();
      this.score = 0;
      this.level = 1;
      this.player.lives = 3;
      this.player.resetPosition();
      this.fleet = new EnemyFleet(this.level);
      this.playerBullets = [];
      this.enemyBullets = [];
      this.particles.clear();
      this.setState(GameState.PLAYING);
      this.updateHUD();
    }

    restartGame() {
      this.startGame();
    }

    togglePause() {
      if (this.state === GameState.PLAYING) {
        this.setState(GameState.PAUSED);
      } else if (this.state === GameState.PAUSED) {
        this.setState(GameState.PLAYING);
      }
    }

    setState(newState) {
      this.state = newState;
      this.dom.overlayMenu.classList.toggle('hidden', newState !== GameState.MENU);
      this.dom.overlayPause.classList.toggle('hidden', newState !== GameState.PAUSED);
      this.dom.overlayLevelClear.classList.toggle('hidden', newState !== GameState.LEVEL_CLEAR);
      this.dom.overlayGameOver.classList.toggle('hidden', newState !== GameState.GAME_OVER);

      if (newState === GameState.GAME_OVER) {
        if (this.score > this.highScore) {
          this.highScore = this.score;
          localStorage.setItem(STORAGE_KEYS.HIGH_SCORE, this.highScore.toString());
        }
        this.dom.finalScore.textContent = this.score.toString().padStart(6, '0');
        this.dom.finalHighScore.textContent = this.highScore.toString().padStart(6, '0');
        this.dom.finalLevel.textContent = this.level.toString().padStart(2, '0');
      }
    }

    updateHUD() {
      this.dom.score.textContent = this.score.toString().padStart(6, '0');
      this.dom.highScore.textContent = this.highScore.toString().padStart(6, '0');
      this.dom.level.textContent = this.level.toString().padStart(2, '0');

      let hearts = '';
      for (let i = 0; i < Math.max(0, this.player.lives); i++) {
        hearts += '♥';
      }
      this.dom.lives.textContent = hearts || '---';
    }

    // AABB 矩形碰撞判定
    checkAABB(a, b) {
      return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      );
    }

    update(dt) {
      this.starfield.update(dt);
      this.particles.update(dt);

      if (this.state === GameState.LEVEL_CLEAR) {
        this.levelClearTimer -= dt;
        if (this.levelClearTimer <= 0) {
          this.level += 1;
          this.fleet = new EnemyFleet(this.level);
          this.playerBullets = [];
          this.enemyBullets = [];
          this.player.resetPosition();
          this.setState(GameState.PLAYING);
          this.updateHUD();
        }
        return;
      }

      if (this.state !== GameState.PLAYING) {
        return;
      }

      // 1. 更新玩家
      this.player.update(dt, this.input);

      // 2. 玩家射擊處理
      if (this.player.canShoot(this.input)) {
        const bullet = this.player.shoot();
        this.playerBullets.push(bullet);
        this.particles.createMuzzleFlash(bullet.x + 2, bullet.y);
        this.sound.playShoot();
      }

      // 3. 更新玩家子彈
      for (let i = this.playerBullets.length - 1; i >= 0; i--) {
        const b = this.playerBullets[i];
        b.y -= b.speed * dt;
        if (b.y < -20) {
          this.playerBullets.splice(i, 1);
        }
      }

      // 4. 更新敵人艦隊
      this.fleet.update(dt);

      // 敵人隨機射擊
      const enemyBullet = this.fleet.tryShoot(dt);
      if (enemyBullet) {
        this.enemyBullets.push(enemyBullet);
      }

      // 5. 更新敵人子彈
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        b.y += b.speed * dt;
        if (b.y > VIRTUAL_HEIGHT + 20) {
          this.enemyBullets.splice(i, 1);
        }
      }

      // 6. 碰撞檢測：玩家子彈 ↔ 敵人
      for (let i = this.playerBullets.length - 1; i >= 0; i--) {
        const bullet = this.playerBullets[i];
        let hit = false;

        for (const enemy of this.fleet.enemies) {
          if (enemy.alive && this.checkAABB(bullet, enemy)) {
            enemy.alive = false;
            hit = true;
            this.score += enemy.points;
            if (this.score > this.highScore) {
              this.highScore = this.score;
            }
            this.particles.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.spriteDef.colors['1'], 20);
            this.sound.playExplosion();
            this.updateHUD();
            break;
          }
        }

        if (hit) {
          this.playerBullets.splice(i, 1);
        }
      }

      // 7. 碰撞檢測：敵人子彈 ↔ 玩家
      if (!this.player.isInvulnerable) {
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
          const bullet = this.enemyBullets[i];
          if (this.checkAABB(bullet, this.player)) {
            this.enemyBullets.splice(i, 1);
            this.player.lives -= 1;
            this.updateHUD();
            this.particles.createExplosion(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, '#ff3366', 24);
            this.sound.playPlayerHit();

            if (this.player.lives <= 0) {
              this.sound.playGameOver();
              this.setState(GameState.GAME_OVER);
            } else {
              this.player.resetPosition();
            }
            break;
          }
        }
      }

      // 8. 條件檢測：敵人入侵防禦線 (Defense Line Breach)
      if (this.fleet.hasReachedDefenseLine()) {
        this.player.lives = 0;
        this.updateHUD();
        this.sound.playGameOver();
        this.setState(GameState.GAME_OVER);
        return;
      }

      // 9. 過關檢測 (Level Clear)
      if (this.fleet.getAliveCount() === 0) {
        this.sound.playLevelClear();
        this.levelClearTimer = 1.2;
        this.dom.levelClearMsg.textContent = `WARP TO WAVE ${(this.level + 1).toString().padStart(2, '0')}...`;
        this.setState(GameState.LEVEL_CLEAR);
      }
    }

    render() {
      // 清空 Canvas 畫布
      this.ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      // 繪製星空背景
      this.starfield.render(this.ctx);

      // 繪製防禦警戒線 (虛線)
      this.ctx.strokeStyle = 'rgba(255, 50, 50, 0.25)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([8, 8]);
      this.ctx.beginPath();
      this.ctx.moveTo(0, DEFENSE_LINE_Y);
      this.ctx.lineTo(VIRTUAL_WIDTH, DEFENSE_LINE_Y);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // 繪製敵人艦隊
      this.fleet.render(this.ctx);

      // 繪製玩家子彈 (附帶雷射發光效果)
      this.ctx.fillStyle = '#00f0ff';
      this.ctx.shadowColor = '#00f0ff';
      this.ctx.shadowBlur = 8;
      for (const b of this.playerBullets) {
        this.ctx.fillRect(b.x, b.y, b.width, b.height);
      }
      this.ctx.shadowBlur = 0;

      // 繪製敵人子彈
      this.ctx.fillStyle = '#ff3366';
      this.ctx.shadowColor = '#ff3366';
      this.ctx.shadowBlur = 6;
      for (const b of this.enemyBullets) {
        this.ctx.fillRect(b.x, b.y, b.width, b.height);
      }
      this.ctx.shadowBlur = 0;

      // 繪製粒子效果
      this.particles.render(this.ctx);

      // 繪製玩家
      if (this.state !== GameState.MENU) {
        this.player.render(this.ctx);
      }
    }

    startLoop() {
      const loop = (timestamp) => {
        if (!this.lastTimestamp) this.lastTimestamp = timestamp;
        let dt = (timestamp - this.lastTimestamp) / 1000;
        this.lastTimestamp = timestamp;

        // 避免視窗切換造成的異常大 dt
        if (dt > 0.1) dt = 0.1;

        this.update(dt);
        this.render();

        requestAnimationFrame(loop);
      };

      requestAnimationFrame(loop);
    }
  }

  // 頁面加載完成後啟動遊戲
  window.addEventListener('DOMContentLoaded', () => {
    const game = new GameManager();
    game.startLoop();
  });
})();
