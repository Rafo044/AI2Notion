# Agent İnkişaf Qaydaları və Arxitektura Standartları

Bu sənəd layihənin kod bazasının təmiz, modulyar və davamlı olmasını təmin etmək üçün **MÜTLƏQ** əməl edilməli olan qaydaları müəyyən edir. AI agent bu qaydalardan kənara çıxmamalıdır.

---

### 1. Sərt Modulyarlıq (Modular Architecture)
Bütün kodlar funksionallığına görə aşağıdakı qovluq strukturuna bölünməlidir. Heç bir fayl "hər şeyi edən" (god object) xüsusiyyətinə malik olmamalıdır.

*   **`src/services/`**: Xarici API-larla (Notion, OpenAI, Gemini) əlaqə saxlayan təmiz xidmətlər.
*   **`src/store/`**: Yerli yaddaş (IndexedDB/Chrome Storage) məntiqləri.
*   **`src/utils/`**: Təkrar istifadə edilə bilən köməkçi funksiyalar (formatlama, parçalama).
*   **`src/background.js`**: Yalnız orkestrator rolunu oynamalı, məntiqləri (logic) servislərdən çağırmalıdır.

### 2. Sətir Limiti və Sadəlik
*   Heç bir `.js` faylı **200 sətirdən** çox olmamalıdır. Əgər limit aşılırsa, məntiq yeni bir modula köçürülməlidir.
*   Funksiyalar maksimum bəsit saxlanılmalı və **Single Responsibility (Tək Məsuliyyət)** prinsipinə uyğun olmalıdır (hər funksiya yalnız bir iş görməlidir).

### 3. Yükün Optimizasiyası (System Performance)
*   **Event-Driven:** Lazım olmadıqda fon işləri (background processes) dayandırılmalıdır. `setInterval` əvəzinə `chrome.alarms` istifadə edilməlidir.
*   **Lazy Loading:** Modullar yalnız tələb olunduqda (import) işə düşməlidir.
*   **Minimal Libraries:** Sistemin çəkisini artırmamaq üçün ağır kitabxanalardan qaçılmalı, mümkün olduqda yerli brauzer API-larına üstünlük verilməlidir.

### 4. Kod Dağınıqlığına Qarşı Mübarizə
*   Yeni xüsusiyyət əlavə edilərkən mövcud faylları şişirtmək qadağandır. Hər yeni böyük xüsusiyyət (məs: AI Analitika) öz xidmət faylına (`src/services/aiProvider.js`) malik olmalıdır.
*   Fayl adları aydın və funksiyanı əks etdirən şəkildə olmalıdır (məs: `notion.js` deyil, `notionProvider.js`).

### 5. Error Handling (Xəta İdarəetməsi)
*   Bütün asinxron sorğular `try-catch` blokları ilə sığortalanmalı və istifadəçiyə anlaşıqlı geri bildiriş (User Feedback) təmin edilməlidir.

---
**DİQQƏT:** AI Agent bu qaydaları hər bir kod dəyişikliyində yoxlamalı və qaydalara uyğun olmayan strukturu dərhal modullaşdırmalıdır.
