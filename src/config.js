/* ===== Supabase 公開設定 =====
   只放 Project URL 和 anon public（publishable）key：這兩個本來就會出現在瀏覽器裡，
   資料安全由資料庫的 Row Level Security 保護。
   絕對不要把 service_role / secret key 放進這裡或任何前端檔案。
   兩個都留空時，網站只用瀏覽器本機儲存（不顯示登入）。 */
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';
/* 正式網址：Google 登入完成後一律導回這裡（Supabase 的 Redirect URLs 也只允許這個網址） */
const SITE_URL = 'https://binduyoga.github.io/yoga-anatomy/';
