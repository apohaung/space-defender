# 🚀 Space Defender (Space Invaders Web Game)

經典 8-Bit 像素風格 Space Invaders 網頁遊戲，採用純前端技術開發（HTML5 Canvas, CSS3, Vanilla JavaScript, Web Audio API），支援響應式設計（RWD）、電腦鍵盤與手機平板多點觸控虛擬搖桿。

![Space Defender Preview](https://raw.githubusercontent.com/github/explore/main/topics/retro-gaming/retro-gaming.png)

---

## 🎮 操作說明 (Controls)

### 💻 電腦 / 筆記型電腦 (Desktop & Laptop)
- **移動 (Move)**：`←` `↑` `↓` `→` 或 `W` `A` `S` `D`
- **射擊 (Fire)**：`Space`（支援按住連續自動射擊，冷卻時間 180ms，可邊移動邊射擊）
- **暫停 / 繼續 (Pause/Resume)**：`P`
- **重新開始 (Restart)**：遊戲結束後按 `R`
- **虛擬搖桿切換**：點擊右上角 `📱 Controls` 按鈕可在桌面模式手動呼叫觸控按鈕測試

### 📱 手機與平板 (Mobile & Tablet)
- **方向控制**：畫面左下角虛擬 D-Pad（▲ ◀ ▶ ▼）
- **射擊按鈕**：畫面右下角大型 `FIRE` 按鈕（支援多點觸控，左手按住移動 + 右手連擊射擊）
- **暫停 / 靜音**：右上角 `⏸` 暫停鍵與 `🔊` / `🔇` 靜音切換
- **直橫向適配**：支援手機橫向與直向適配，並遵循 iOS Notch / Dynamic Island Safe Area。

---

## 👾 計分與關卡系統
- **第一排指揮官 (金/紅)**：40 Points
- **第二排突擊者 (青藍)**：30 Points
- **第三排巡洋者 (洋紅)**：20 Points
- **第四排偵察兵 (亮綠)**：10 Points
- **動態難度**：每消滅一隻敵人，剩餘外星人移動速度提升；全數消滅後進入下一波（速度與射擊頻率提升 10%）。
- **最高分儲存**：自動將分數紀錄於瀏覽器 `localStorage`。

---

## 🌐 如何部署到 GitHub Pages (Deployment Guide)

本專案為純靜態網頁架構，無需建置步驟（No Build Step），上傳即可直接運行！

### 步驟 1：建立 GitHub Repository
1. 登入 [GitHub](https://github.com/)。
2. 點擊右上角 `+` -> **New repository**。
3. 命名為 `space-defender` 或 `space-invaders`，勾選 **Public**，點擊 **Create repository**。

### 步驟 2：上傳專案檔案
在本地終端機（Terminal）執行以下指令：
```bash
# 1. 進入專案目錄
cd "/Users/hsinyi/Desktop/space game"

# 2. 初始化 Git 並提交
git init
git add .
git commit -m "feat: initial release of Space Defender web game"

# 3. 綁定 GitHub 遠端倉庫並推送 (請將 YOUR-USERNAME 換成您的 GitHub 帳號)
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/space-defender.git
git push -u origin main
```
*(也可以直接在 GitHub 網頁上點擊 **Upload files**，將 `index.html`、`style.css`、`game.js` 直接拖曳上傳)*

### 步驟 3：開啟 GitHub Pages
1. 在 GitHub 專案頁面點擊 **Settings**（設定）。
2. 點擊左側選單的 **Pages**。
3. 在 **Build and deployment** 下方的 **Source** 選擇 `Deploy from a branch`。
4. **Branch** 選擇 `main` 分支與 `/ (root)` 資料夾，點擊 **Save**。
5. 等待 1~2 分鐘，上方即會出現您的專屬遊戲網址（例如：`https://YOUR-USERNAME.github.io/space-defender/`）！
