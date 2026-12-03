/* Where the knowledge base's login and functions live. The project ref and the publishable (anon) key are public: the
   key only lets a browser sign in with Supabase Auth; what an account may see is decided by the functions, which check
   the account in kb_accounts. Never a secret key (service role or secret type) here: ssn-poort.js refuses to start with one.
   anonKey is filled in at go-live (YVO-STAPPEN.md, "Login"); with the placeholder the page says it is not set up. */
window.SSN_CONFIG = {
  supabase: "https://uemspezaqxmkhenimwuf.supabase.co",
  functies: "https://uemspezaqxmkhenimwuf.supabase.co/functions/v1",
  anonKey: "sb_publishable_tQ4U4eXrA7xoELjYrZ3OAg_EN5M6pfP",
  privacy: "privacy.html"
};
