# LED 弧形速算器

這是一個純前端靜態網站 / PWA，適合部署到 Cloudflare Pages。部署後由 Cloudflare 主機提供服務，不依賴本機伺服器，也不依賴 tunnel，所以電腦關機後網址仍會有效。

## 專案結構

```text
.
├── index.html
├── styles.css
├── app.js
├── manifest.webmanifest
├── sw.js
├── icon.svg
├── _headers
├── _redirects
├── scripts/
│   └── build.js
├── package.json
└── dist/              # npm run build 後產生，部署輸出目錄
```

## 本機建置

```bash
npm run build
```

建置完成後，Cloudflare Pages 要使用的輸出資料夾是：

```text
dist
```

## Cloudflare Pages 設定

在 Cloudflare Pages 建立專案時使用以下設定：

```text
Framework preset: None
Build command: npm run build
Build output directory: dist
```

如果是用 GitHub 部署，將整個專案推到 GitHub，Cloudflare Pages 連接該 repository 後會自動執行 build。

如果是手動上傳，先在本機執行 `npm run build`，再把 `dist` 資料夾上傳到 Cloudflare Pages。

## 關於網址

`trycloudflare.com` 或本機 tunnel 只是臨時預覽，電腦關機後會失效。

Cloudflare Pages 部署完成後會產生固定網址，例如：

```text
https://你的專案名稱.pages.dev
```

這個網址由 Cloudflare 託管，不會因為你的電腦關機而 404。

## 手機使用方式

部署到 Cloudflare Pages 後，用手機開啟 `https://你的專案名稱.pages.dev`。

iPhone Safari：

```text
分享 → 加入主畫面
```

Android Chrome：

```text
選單 → 加到主畫面 / 安裝應用程式
```

加入主畫面後會用 App 形式開啟。第一次開過並完成快取後，沒有網路時也能開啟已快取的速算器。
