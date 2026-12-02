# 部署方式（Bindu Yoga）

兩個網站都用 **GitHub Free for Organizations** 和 GitHub Pages 免費發布，不需要任何付費方案。

| 網站 | 公開網址 | Organization | 公開 repo | 私有來源 repo |
|---|---|---|---|---|
| 瑜伽體式解剖圖譜 | https://binduyoga.github.io/yoga-anatomy/ | `BinduYoga` | `yoga-anatomy` | `yoga-anatomy-src` |
| 梵文測驗（Yoga Chikitsa） | https://binduyoga-chikitsa.github.io/ | `BinduYoga-Chikitsa` | `binduyoga-chikitsa.github.io` | `yoga-chikitsa-src` |

## 為什麼用兩個 Organization
瀏覽器的 localStorage 是以網域（Origin）區分，不以路徑區分。
- yoga-anatomy 將來開放 Google 登入後，登入憑證會存在 `binduyoga.github.io` 的 localStorage。
- 把 Chikitsa 放到另一個 Organization，它的網址就是另一個 Origin，讀不到 Anatomy 的資料。
- Organization 免費，也不算個人帳號，不違反 GitHub 服務條款。

規則：**`BinduYoga` 這個 Organization 只放 yoga-anatomy 一個 Pages 網站。** 以後的新工具，請放到新的 Organization，或其他不開 Pages 的 repo。

## 架構（兩個 Organization 各自一套）
```
私有來源 repo（*-src）  ── 日常開發、提交都在這裡，不公開
        │  GitHub Actions「發布到公開網站」（手動執行＋勾選確認，只限 main）
        │  使用該 Organization 自己的 GitHub App 短效 token
        ▼
公開 repo ── 只有 bot 的 commit，GitHub Pages 從這裡發布
```
- 公開 repo 的 commit 作者、提交者、推送者和 Pages 部署紀錄，都是 `<app 名稱>[bot]`。
- yoga-chikitsa 的公開 repo 只發布網站必要檔案（網頁、Service Worker、manifest、圖示、字型與字型授權、README）；`tools/`、`DEPLOYMENT.md`、workflow 只留在私有 src repo。commit 訊息固定為「Bindu Yoga 網站更新 日期」。
- 每個 App 只安裝在自己 Organization 的那一個公開 repo，權限只有 **Contents: Read and write**。
- App 私鑰只存在私有 repo 的 **repo 層級** Actions Secret，不會出現在任何檔案裡。
- 免費方案的限制：私有 repo 不能使用 Environment 的 Required reviewers 和 Environment secrets，所以本設計改用以下三道防護：
  1. 只能手動執行。
  2. 執行時必須勾選「確認發布」（預設不勾）。
  3. 只能從 `main` 分支發布。

## 一次性設定（Organization Owner 操作）
以下步驟兩個 Organization 各做一次，名稱對照：

| 項目 | BinduYoga（Anatomy） | BinduYoga-Chikitsa（Chikitsa） |
|---|---|---|
| 公開 repo | `yoga-anatomy` | `binduyoga-chikitsa.github.io`（名稱必須完全相同，網址才會是根目錄） |
| 私有 repo | `yoga-anatomy-src` | `yoga-chikitsa-src` |
| App 名稱 | `Bindu Yoga Publisher` | `Bindu Yoga Chikitsa Publisher` |
| App Homepage URL | `https://binduyoga.github.io/yoga-anatomy/` | `https://binduyoga-chikitsa.github.io/` |
| Pages 資料夾 | `/docs` | `/ (root)` |

### 1. Organization
1. 建立 Organization：右上角 **+ → New organization → Free**。聯絡 email 用品牌 Gmail。
2. **Settings → Member privileges**：Base permissions 設為 **No permission**。
3. **People**：把自己的成員身分設為 **Private**。
4. **Settings → Profile**：名稱「Bindu Yoga」，email 用品牌 Gmail，或留空。
5. 建立上表的公開 repo（**不要**勾選自動建立 README，保持空的）和私有 repo。

### 2. GitHub App
1. Organization **Settings → Developer settings → GitHub Apps → New GitHub App**：
   - App name、Homepage URL：見上表
   - Webhook：取消勾選 **Active**
   - Repository permissions：**Contents → Read and write**，其他全部 No access
   - Where can this GitHub App be installed：**Only on this account**
2. 建立後，記下頁面上的 **Client ID**。按 **Generate a private key**，會下載一個 `.pem` 檔。
3. 左側 **Install App** → 安裝到該 Organization → **Only select repositories**：只選上表的公開 repo。

### 3. 私有來源 repo 的 Secret 與 Variable
**Settings → Secrets and variables → Actions**（用 repo 層級，不需要 Environment）：
- **Secrets** 分頁 → **New repository secret**：名稱 `PUBLISHER_PRIVATE_KEY`，內容貼上該 Organization 的 App `.pem` 檔的全部文字。
- **Variables** 分頁 → **New repository variable**：名稱 `PUBLISHER_CLIENT_ID`，內容填該 App 的 Client ID。
- 設定完成後，**刪除電腦上的 `.pem` 檔**，或存進密碼管理器。不要放進任何資料夾或 repo。
- 建議：**Settings → Actions → General → Workflow permissions** 選 **Read repository contents and packages permissions**。

### 4. 第一次發布
公開 repo 是空的，所以還沒有 `main` 分支，Pages 設定裡也就選不到 `main`。**這是正常的**，第一次發布會建立它。
1. 把本機的來源推送到私有 repo 的 `main`。
2. 到私有 repo → **Actions → 發布到公開網站 → Run workflow**：
   - Branch 選 `main`
   - 勾選「確認發布到公開網站」
   - 按 **Run workflow**
3. 完成後，公開 repo 就會有 `main` 分支和第一個 bot commit。

### 5. GitHub Pages（第一次發布之後）
- 公開 repo **Settings → Pages** → Source 選 **Deploy from a branch** → Branch `main`，資料夾見上表 → Save。
- 等 1–2 分鐘出現網址後，勾選 **Enforce HTTPS**。

### 6. 個人帳號隱私
- 個人 GitHub **Settings → Public profile**：關閉 **Include private contributions on my profile**，私有 repo 的活動才不會出現在個人頁面。
- **Settings → Emails**：開啟 **Keep my email addresses private** 和 **Block command line pushes that expose my email**。
- 不要用個人帳號在公開 repo 留言、開 issue 或按星號，這些都會公開顯示帳號。

## 日常更新流程
1. 在本機修改來源。
2. 執行建置：
   - yoga-anatomy：`bash build.sh`（也會依 `SITE_URL` 重新產生分享 QR code，並把 `VERSION` 寫進頁尾）
   - yoga-chikitsa：`python tools/build.py`（也會依 `SHARE_URL` 重新產生網址 QR code）
3. 建置會自動掃描機密和非品牌網址，並重新計算 CSP 雜湊與 Service Worker 版本。把建置結果一起 commit。
4. 推送到私有 repo 的 `main`。推送**不會**自動公開。
5. 到私有 repo → **Actions → 發布到公開網站 → Run workflow**，勾選確認後執行。
6. 約 1–2 分鐘後，GitHub Pages 更新完成。使用者下次開啟網站就會拿到新版，序列和學習紀錄不受影響。

## 一般內容更新：簡易操作（以 yoga-anatomy 為例）
適用：修改文字、體式說明、呼吸法、頁面樣式等。**不要**改動 localStorage key（`yoga-anatomy-v1`）、`SITE_URL` 或 Supabase 設定。

| 要改的內容 | 檔案 |
|---|---|
| 體式名稱、肌肉、益處、注意事項 | `src/data.js` |
| 呼吸法、唱誦 | `src/breath.js` |
| 序列模組、課程範本 | `src/modules.js`、`src/seq.js` |
| 頁面文字、版面、樣式、頁尾 | `src/shell.html` |
| 隱私權政策 | `src/privacy.html` |
| 版本號與日期（頁尾顯示） | `VERSION`，格式 `1.2 2027.01.15` |

步驟：
1. 修改上表的檔案。
2. 打開 `VERSION`，把版本號加一、日期改成今天，例如 `1.1 2026.12.02` → `1.2 2027.01.15`。
3. 在專案資料夾執行建置：
   ```
   bash build.sh
   ```
   出現 `BUILD BLOCKED` 就照訊息修正，不要略過。
4. 本機確認：執行 `python -m http.server 8000 --directory docs`，用瀏覽器打開 http://localhost:8000 ，看一下改動的頁面（瀏覽器開發者工具可切換手機尺寸）。看完按 Ctrl+C 關閉。
5. 提交並推送到私有 repo：
   ```
   git add -A
   git commit -m "內容更新：（簡短說明）"
   git push
   ```
6. 到 `yoga-anatomy-src` → **Actions → 發布到公開網站 → Run workflow** → Branch `main`、勾選「確認發布」→ Run。
7. 約 1–2 分鐘後打開 https://binduyoga.github.io/yoga-anatomy/ ，頁尾的版本號變成新的，就代表更新完成。
   - 已經開過網站的使用者，下次開啟時 Service Worker 會換上新版，並顯示「網站已更新到最新版本」。序列不受影響。

yoga-chikitsa 的流程相同，只是建置指令改成 `python tools/build.py`，Actions 在 `yoga-chikitsa-src` 執行。

## 清除以個人帳號觸發的 Pages 部署紀錄
在公開 repo 的 **Settings → Pages** 開啟或修改設定時，GitHub 會用操作者的個人帳號立即部署一次。公開 repo 的 Actions 和部署紀錄任何人都看得到。清除方式：
1. 到私有 repo → **Actions → 發布到公開網站 → Run workflow**，勾選「確認發布」和「內容沒有變更也重新部署」。bot 會推送一個不改任何檔案的空 commit，觸發由 bot 執行的新部署。
2. 等新部署完成（公開 repo → **Actions** 裡新的「pages build and deployment」，觸發者是 bot）。
3. 公開 repo → **Actions** → 觸發者是個人帳號的每一筆 run → 右上「⋯」→ **Delete workflow run**。
4. 公開 repo 首頁右側 **Deployments → github-pages**：如果還看得到個人帳號的舊部署，可以忽略（已不是使用中的版本），或請我用 API 協助刪除。
- 以後盡量不要再改 Pages 設定；如果改了，就再做一次以上步驟。

## 重建公開 repo（清除公開 Git 歷史）
公開 repo 只放 bot 發布的快照，原始碼和歷史都在私有 src repo，所以可以隨時刪除後重建，不會遺失任何東西。使用者的序列存在瀏覽器，網址不變就不受影響。
1. 暫時增加 App 權限：Organization **Settings → Developer settings → GitHub Apps → Bindu Yoga Publisher → Permissions & events**，Repository permissions 加上 **Pages → Read and write** 和 **Administration → Read and write**（GitHub 建立 Pages 網站的 API 需要）→ Save；接著到 **Settings → GitHub Apps → Bindu Yoga Publisher → Configure**，接受權限變更（Review request → Accept）。App 只安裝在這一個 repo，而且平常發布的 token 只要求 Contents 權限。
2. 公開 repo **Settings → General → Danger Zone → Delete this repository**。從這一步到第 5 步完成前，網站會暫時顯示 404，請連續完成。
3. 建立同名的**公開** repo（**不要**勾選自動建立 README，保持空的）。
4. App 安裝範圍：**Settings → GitHub Apps → Bindu Yoga Publisher → Configure → Only select repositories**，重新選擇這個 repo → Save。
5. 私有 src repo → **Actions → 發布到公開網站 → Run workflow**：勾選「確認發布」和「第一次設定 GitHub Pages」。bot 會推送第一個 commit、開啟 Pages（main /docs）並嘗試強制 HTTPS，部署紀錄只會出現 bot。
6. 完成後，**不要**再手動修改 Settings → Pages（手動修改會以個人帳號產生部署紀錄）。如果 HTTPS 還沒強制，可以等幾分鐘後再執行一次 workflow（同樣勾選「第一次設定 GitHub Pages」）。
7. 確認網站正常、HTTPS 已強制後，回到第 1 步的頁面，把 **Pages** 和 **Administration** 改回 **No access** → Save，App 恢復成只有 Contents 權限。
- 如果第 5 步仍顯示無法開啟 Pages：改用手動方式，在公開 repo 的 **Settings → Pages** 選 main /docs。這會產生一筆個人帳號的部署紀錄，之後依「清除以個人帳號觸發的 Pages 部署紀錄」處理。

## 發布 workflow 會自動檢查
- 沒勾選確認，或不是 `main`：停止，不發布。
- 建置發現機密、或出現品牌以外的 `*.github.io` 網址：停止。
- 建置結果和已提交的不一致：停止。
- 公開內容含有 GitHub noreply email：停止。
- 新 commit 的作者、提交者不是 bot：停止。

## 發布前檢查
- 本機測試通過：
  - yoga-anatomy：`test/run-security-tests.js`、`test/run-sync-tests.js`
  - yoga-chikitsa：梵文測驗手動檢查
- 建置沒有出現 `BUILD BLOCKED`。
- `git diff` 沒有出現個人姓名、私人 email、本機路徑或任何金鑰。
