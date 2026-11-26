// Site settings. Leave supabaseUrl empty to run the offline demo (saved in this browser only).
window.MAWJ_CONFIG = {
  supabaseUrl: "",   // e.g. https://abcd1234.supabase.co
  anonKey: "",       // the "anon public" key from Supabase > Project Settings > API
  // Company name, WhatsApp and InstaPay are edited by the owner inside the dashboard (Settings tab). These are only first-run defaults.
  whatsapp: "201000000000",
  instapay: { handle: "", phone: "01000000000", name: "" },
  holdHours: 2       // unpaid bookings hold seats this long (must match schema.sql)
};
