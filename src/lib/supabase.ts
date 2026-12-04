import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://cmqkbhmlwpewdnvaatqz.supabase.co";
const supabaseKey = "sb_publishable_VeQW3QYR8nGHjG3eBlkB9A_QA9EYbdM";

export const supabase = createClient(supabaseUrl, supabaseKey);
