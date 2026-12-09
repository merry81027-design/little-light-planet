# 微光星球｜幸福資料與 Google 試算表同步

## 專案檔案

- `index.html`：網站畫面、星球、流星動畫與互動邏輯。
- `happiness.json`：目前已整理的 140 則幸福內容，作為本機備援資料。
- `config.js`：Google Apps Script 網頁應用程式網址設定。
- `Code.gs`：Google Apps Script，讀取試算表中已核准公開的新增回答。

網站啟動時會先載入 `happiness.json`，再嘗試讀取 Google 試算表。試算表中已核准的回答會合併進去；完全相同或只有空白、常見標點差異的內容會去重。若 Google 連線暫時失敗，網站仍會使用 `happiness.json` 顯示原有內容。

## 一、在 Google 試算表設定核准欄

本專案已依照目前提供的試算表連結設定：

- 試算表 ID：`1PDZiuJiU0pFEu50Nmiq3pDWKEH-RGx9kjZKWe9q_otI`
- 工作表 gid：`1681027082`
- 六個資料欄：幸福時刻、看見、聽見、聞到、嚐到、摸到

1. 開啟原本的 Google 試算表。
2. 選擇「擴充功能」→「Apps Script」。
3. 將本資料夾中的 `Code.gs` 全部內容貼進 Apps Script 編輯器，取代預設程式碼，並儲存。
4. 在上方函式選單選擇 `setupLittleLight`，按「執行」。
5. 第一次執行時依照 Google 畫面授權 Apps Script 存取這份試算表。
6. 回到試算表最右側，應會看到新欄位「網站公開」，且資料列有核取方塊。

**重要：** 請逐筆檢查表單回答。只有確認內容適合公開、沒有姓名／電話／帳號／其他可識別個人資訊的資料，才勾選「網站公開」。未勾選的回答不會傳到網站。Apps Script 只輸出六個幸福文字欄位，不會輸出其他欄位。

## 二、部署 Apps Script 網頁應用程式

1. 在 Apps Script 右上角選「部署」→「新增部署作業」。
2. 類型選「網頁應用程式」。
3. 執行身分選「我」。
4. 存取權選「所有人」（Anyone），讓學生不必登入 Google 也能讀取核准後的幸福文字。
5. 按「部署」，複製結尾為 `/exec` 的網頁應用程式網址。

這個網址是公開讀取端點。公開前請先確認 Apps Script 內容仍然只回傳核准過的六類文字；不要改成整份試算表 JSON，也不要把原始工作表分享給所有人。

若學校 Google Workspace 管理政策不允許「所有人」存取，請勿改用公開原始試算表來繞過限制；可先詢問管理員，或改採由教師手動維護的公開資料分頁。

## 三、將 Apps Script 網址放進網站

1. 開啟 GitHub 專案中的 `config.js`。
2. 將 `GOOGLE_SHEETS_API_URL` 的空字串替換成剛剛複製的 `/exec` 網址，例如：

```js
window.LITTLE_LIGHT_CONFIG = {
  GOOGLE_SHEETS_API_URL: "https://script.google.com/macros/s/你的部署識別碼/exec"
};
```

3. Commit changes。若 GitHub 已連接 Vercel，Vercel 會自動重新部署。
4. 開啟網站測試，點擊「靠近一顆微光」，確認有出現核准過的新增資料。

## 四、日後新增幸福回答

1. 新的 Google 表單回覆會照常進入原本的回覆工作表。
2. 教師檢查新回覆是否適合公開。
3. 只有適合公開的資料才勾選該列「網站公開」。
4. 網站下次載入時會自動讀取，不需要修改 `index.html`、`happiness.json` 或重新部署 Vercel。

建議勾選後重新整理網站測試。網站會將試算表資料與 `happiness.json` 內既有的整理資料合併，並去除完全相同的回答。

## 五、資料更新與維護原則

- 網站設計或動畫要修改：更新 `index.html`。
- 原有整理資料要修訂：更新 `happiness.json`。
- Apps Script 部署網址要修改：更新 `config.js`。
- 新增表單回答：審核後勾選 Google 試算表的「網站公開」，不必改程式碼。
- Apps Script 讀取失敗時，網站會退回使用 `happiness.json`，原本網站仍可顯示。
- `happiness.json` 是靜態備援，不會自動寫回 Google 試算表。
