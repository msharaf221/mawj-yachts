// Site settings. Leave supabaseUrl empty to run the offline demo (saved in this browser only).
window.MAWJ_CONFIG = {
  supabaseUrl: "",   // e.g. https://abcd1234.supabase.co
  anonKey: "",       // the "anon public" key from Supabase > Project Settings > API
  whatsapp: "201000000000",            // owner WhatsApp, country code, no plus
  instapay: { handle: "mawj@instapay", phone: "01000000000", name: "اسم المالك" }, // placeholders
  holdHours: 2       // unpaid bookings hold seats this long (must match schema.sql)
};
