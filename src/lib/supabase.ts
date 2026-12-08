import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://cmqkbhmlwpewdnvaatqz.supabase.co";
const supabaseKey = "sb_publishable_VeQW3QYR8nGHjG3eBlkB9A_QA9EYbdM";

// A password-reset link can land anywhere on the site (Supabase falls back to the
// home page if the address isn't on its allow list). Before Supabase reads the
// link, move it to /reset-password so the person can set a new password there.
if (typeof window !== "undefined") {
  const { pathname, search, hash } = window.location;
  const recovery = /(^|[#&?])type=recovery(&|$)/.test(hash) || /(^|[?&])type=recovery(&|$)/.test(search);
  const expired = /error_code=otp_expired/.test(hash) || /error_code=otp_expired/.test(search);
  if ((recovery || (expired && (pathname === "/" || pathname === "/login"))) && pathname !== "/reset-password") {
    window.history.replaceState(null, "", "/reset-password" + search + hash);
  }
}

export const supabase = createClient(supabaseUrl, supabaseKey);
