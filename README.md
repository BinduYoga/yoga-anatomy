# 瑜伽體式解剖圖譜｜Bindu Yoga 一點瑜伽

> A little practice, a lifetime of change.

網站：https://binduyoga.github.io/yoga-anatomy/

免費的瑜伽學習工具，沒有廣告、不收費：

- 122 個體式的肌肉解剖圖、益處與注意事項
- 阿斯坦加 1 級／2 級簡單版、1 級完整序列，含開課頌與閉課頌
- 「我的序列」：模組化編排、巔峰體式分析、上一步／下一步、JSON 匯出與匯入
- 呼吸法與唱誦
- 不登入也能完整使用（資料只存在你的瀏覽器）；可選擇用 Google 登入在多台裝置同步

隱私權政策：https://binduyoga.github.io/yoga-anatomy/privacy.html

## 專案結構
- `src/`：原始碼（`build.sh` 建置）
- `docs/`：GitHub Pages 發布的網站（建置產生，含 CSP、Referrer Policy、本地化的 supabase-js＋SRI）
- `supabase/`：資料表、RLS、額度與頻率限制（`schema.sql`）、權限測試（`rls_test.sql`）、用量監控（`monitoring.sql`）
- `test/`：本機同步與資安回歸測試
- `vendor/`：第三方套件（supabase-js 2.118.0，MIT 授權，見 `vendor/supabase-js-LICENSE.txt`）

設定與部署請見 [SUPABASE_SETUP.md](SUPABASE_SETUP.md)、[DEPLOYMENT.md](DEPLOYMENT.md)。
