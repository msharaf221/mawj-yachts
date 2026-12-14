# Mawj (موج) — حجز يخوت

موقع حجز رحلات بحرية، عربي RTL، ثابت (GitHub Pages) + باك إند مجاني على Supabase.
الصفحات: `index.html` للعميل، `admin.html` للوحة صاحب المركب.

## التشغيل محليًا

```bash
python3 -m http.server 8080
# العميل:  http://localhost:8080/index.html
# الإدارة:  http://localhost:8080/admin.html
```

- بدون Supabase، الموقع بيعمل في وضع تجريبي وبيحفظ في المتصفح بس، وباسورد اللوحة `demo`.

## ربط Supabase (لما تبقى جاهز للطلبات الحقيقية)

1. اعمل مشروع Supabase جديد.
2. شغّل `supabase/schema.sql` من SQL Editor.
3. افتح `config.js` وحط:
   - `supabaseUrl`: Project URL
   - `anonKey`: anon public key
4. بعدها الطلبات بتتسجل في قاعدة البيانات، واللوحة بتقراها.

## الإعدادات (config.js)

| المفتاح | إيه هو |
|---|---|
| `supabaseUrl` / `anonKey` | اتصال Supabase (فاضي = وضع تجريبي) |
| `whatsapp` | رقم واتساب (كود الدولة بدون +) |
| `instapay` | بيانات إنستاباي للتحويل |
| `holdHours` | مدة حجز الأماكن قبل الدفع (لازم تطابق `schema.sql`) |

- بيانات المراكب والأسعار في `data.js` (أو من تبويب الإعدادات في اللوحة).

## النشر

- GitHub Pages من فرع `main` / root، أو أي استضافة ملفات.
- الخطوط في `fonts/`، والصور والفيديو في `media/`.
