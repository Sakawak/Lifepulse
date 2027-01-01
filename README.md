# LifePulse v2.0 — Daily Personal Assistant (Android)

تحديث **v2.0** يشمل:
- **الطقس الحي + مفاتيح الطقس (Weather & Forecast):** يعمل مجاناً عبر Open-Meteo (طقس لحظي + توقعات الساعات القادمة + 7 أيام + بحث مدن + GPS) مع دعم اختياري لمفتاح **WeatherAPI.com** (لجودة الهواء AQI والتنبيهات) أو **OpenWeatherMap** من صفحة الإعدادات.
- **البحث في الأخبار وتثبيت المواضيع (Custom News Search & Pinned Topics):** ابحث عن أي موضوع بالعربي أو الإنجليزي مع فلتر زمني (24 ساعة / 7 أيام / 30 يوم) وثبّت مواضيعك المفضلة كـ Tabs دائمة.
- **تصدير واستيراد JSON حقيقي على أندرويد:** عبر `@capacitor/filesystem` و `@capacitor/share` (مشاركة مباشرة لـ Google Drive / Files / WhatsApp أو الحفظ في Documents أو نسخ JSON) مع خيار تضمين/استثناء مفاتيح الـ API.
- **تحديث التطبيق بدون مسحه (In-Place APK Updates):** ترقيم تلقائي متزايد (`versionCode` / `versionName`) مع التحقق من بصمة الـ Keystore الدائمة في كل بناء عبر GitHub Actions.
- **تصميم أنيق + الوضع الليلي (Light / Dark / System):** واجهة جديدة مع خط Cairo + Plus Jakarta Sans، أيقونات SVG، شريط مواقيت الصلاة الاختياري، متتبع العادات اليومية (Habits & Streaks)، مؤقت التركيز (Pomodoro)، ملخص الصباح بالـ AI (Morning Briefing)، وشعارات الأندية في مركز المباريات.

## بناء واستخراج الـ APK من GitHub Actions
1. ارفع التحديثات على فرع `main` وتأكد من وجود Secret باسم `ANDROID_DEBUG_KEYSTORE_BASE64` في إعدادات المستودع.
2. افتح تبويب **Actions** وانتظر انتهاء **Build LifePulse Android APK** (ستجد بصمة التوقيع ورقم الإصدار في ملخص الـ Run).
3. حمّل **`LifePulse-Android-APK`** من **Artifacts** وثبّته مباشرة فوق النسخة السابقة بدون مسح بياناتك.
