# Supabase 設定步驟（Google 登入＋跨裝置同步）

完成後，網站 https://binduyoga.github.io/yoga-anatomy/ 可以用 Google 帳號登入，「我的序列」會自動同步到手機、平板和電腦。沒登入的人照樣可以使用，序列只存在自己的瀏覽器。

> **一律使用 Bindu Yoga 的品牌 Gmail** 登入 Supabase 和 Google Cloud，不要用個人或公司帳號，品牌和個人資訊才能分開。
>
> 全部用免費方案就夠用。過程中會看到兩把 key：**anon public**（可以公開，要給 Claude）和 **service_role**（等同管理員密碼，絕對不要給任何人、不要放進網站或 GitHub）。

## 1. 建立 Supabase 專案
1. 到 https://supabase.com 用 **品牌 Gmail（Google 登入）** 註冊，建立 Organization「Bindu Yoga」，按 **New project**。
2. 名稱填 `yoga-anatomy`，資料庫密碼按 Generate 並自己存好，Region 選 **Northeast Asia (Tokyo)** 或 **Southeast Asia (Singapore)**。
3. 等一兩分鐘專案建好。

## 2. 建立資料表與權限
1. 左側選 **SQL Editor** → **New query**。
2. 打開 repo 裡的 `supabase/schema.sql`，全部複製貼上，按 **Run**。看到 `Success. No rows returned` 就完成了。
3. （選做）左側 **Table Editor** 會看到 `sequences` 和 `user_settings` 兩張表，旁邊標示 RLS enabled。

## 3. 建立 Google 登入用的 OAuth 用戶端
1. 先在 Supabase：左側 **Authentication** → **Sign In / Providers** → **Google**，畫面上會顯示 **Callback URL**，長得像
   `https://xxxxxxxx.supabase.co/auth/v1/callback`，先複製起來。
2. 到 https://console.cloud.google.com/ ，上方選或建立一個專案（例如 `yoga-anatomy`）。
3. 左側 **API 和服務** → **OAuth 同意畫面**：
   - User type 選 **外部**，App 名稱填「Bindu Yoga・一點瑜伽」，**使用者支援 email 和開發人員聯絡 email 都填品牌 Gmail**（使用者在同意畫面看得到支援 email）。
   - 應用程式首頁填 `https://binduyoga.github.io/yoga-anatomy/`，隱私權政策填 `https://binduyoga.github.io/yoga-anatomy/privacy.html`。
   - 範圍（Scopes）保留預設的 email、profile、openid 即可。
   - 發布狀態按 **發布應用程式**（不然只有測試使用者能登入）。
4. 左側 **憑證** → **建立憑證** → **OAuth 用戶端 ID**：
   - 應用程式類型：**網頁應用程式**
   - 已授權的 JavaScript 來源：`https://binduyoga.github.io`
   - 已授權的重新導向 URI：貼上第 1 步複製的 Supabase **Callback URL**
   - 按建立，複製 **用戶端 ID** 和 **用戶端密鑰**。

## 4. 在 Supabase 啟用 Google
1. 回到 Supabase **Authentication** → **Sign In / Providers** → **Google**，打開 **Enable**。
2. 貼上 Client ID 和 Client Secret，按 **Save**。

## 5. 設定登入後要回到的網址
**Authentication** → **URL Configuration**：
- **Site URL**：`https://binduyoga.github.io/yoga-anatomy/`
- **Redirect URLs** 按 Add URL，**只加入正式網址一個**：`https://binduyoga.github.io/yoga-anatomy/`
  - 不要使用萬用字元（`*`），也不要把 localhost 加進正式專案。
  - 本機測試請另外建立一個「測試用」Supabase 專案，在那個專案才加入 `http://localhost:8767/`。
  - 之後如果改用自訂網域，記得同時更新這裡、`src/config.js` 的 `SITE_URL`，以及 Google 憑證的 JavaScript 來源。

## 6. 把公開設定給 Claude
**Project Settings** → **API Keys**，複製：
- **Project URL**（`https://xxxxxxxx.supabase.co`，在 Project Settings → Data API 或首頁 Connect 也看得到）
- **Publishable key**（以 `sb_publishable_` 開頭）——**優先用這個**。如果專案只有舊版 key，才用 **anon public**（以 `eyJ` 開頭）。

把這兩個貼給 Claude，Claude 會填進 `src/config.js`、重新建置並 commit，你再執行 `git push` 即可。
**不要**貼 **Secret key**（`sb_secret_…`）或 **service_role** key，它們等同管理員密碼。

## 7. 安全測試：確認每個人只看得到自己的序列
打開 SQL Editor → New query，貼上 repo 裡的 `supabase/rls_test.sql` 全部內容後按 **Run**。

這個測試會在一個交易裡建立兩個假帳號，**切換成 `authenticated` 角色並模擬兩個不同的 JWT 使用者 id**，再切換成未登入的 `anon` 角色，逐項檢查：
- A 只看得到自己的序列，user_id 自動設成 A
- 樂觀鎖：正確版本更新 1 筆、舊版本更新 0 筆、前端送來的 version 會被忽略
- B 讀不到、改不到、刪不到 A 的序列和設定，也不能冒充 A 新增
- B 呼叫「刪除帳號」只會刪到自己
- anon 完全讀不到資料、也不能呼叫刪除帳號

最後看到 `NOTICE: ALL RLS TESTS PASSED` 就是全部通過；任何一項失敗都會直接報錯。測試最後會 rollback，不會留下任何資料。
（SQL Editor 預設是管理員身分，會略過 RLS；所以這個測試一定要先 `set local role authenticated`，不能直接用管理員查詢來判斷安全性。）

## 8. 免費專案閒置暫停
Supabase 免費專案一週沒有使用可能會被暫停。暫停期間網站照常可以編排、修改，資料先存在每台裝置，狀態列會顯示「雲端服務暫時無法連線」。到 Supabase 後台按 **Restore project** 恢復後，各裝置會自動把期間的修改補傳上去。

## 9. 舊的 GitHub 同步
GitHub Gist 同步已停用。之前設定過的裝置，打開「我的序列」會看到提示，可以「從 Gist 取回序列」或「下載 Gist 備份」，完成後網站會刪除這台裝置上的 token。最後請到 https://github.com/settings/personal-access-tokens 撤銷那個 token。

## 常見問題
- **按「以 Google 登入」後出現 redirect_uri_mismatch**：Google 憑證裡的「已授權的重新導向 URI」必須和 Supabase 的 Callback URL 一字不差。
- **登入後跳回 localhost 或錯誤網址**：檢查第 5 步的 Site URL 與 Redirect URLs。
- **網站更新會不會清掉資料？** 不會。序列存在 Supabase 和每個人自己的瀏覽器，跟網站檔案分開；更新網站只換程式。
