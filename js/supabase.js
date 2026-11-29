// Supabase configuration

const SUPABASE_URL = "https://aprvjdhhwgrnuxjxzqwn.supabase.co";

const SUPABASE_KEY = "sb_publishable_VppDsAeVh0XkIdv6w6jybA_M8Zvyzj7";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);