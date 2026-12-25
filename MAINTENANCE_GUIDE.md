# श्री राम जानकी मंदिर वेबसाइट — Maintenance Guide

अब पूरी वेबसाइट **बिना HTML कोड बदले** सिर्फ़ आसान फ़ाइलों से अपडेट और मेंटेन की जा सकती है।

---

## 1. नई आरती जोड़ना या पुरानी आरती में बदलाव करना

सभी आरतियाँ `content/aarti/` फ़ोल्डर में रखी हैं:
- `content/aarti/pratah.txt` — प्रातः आरती पेज
- `content/aarti/sandhya.txt` — संध्या आरती पेज
- `content/aarti/sangrah.txt` — आरती संग्रह पेज

### तरीका A — सीधे `.txt` फ़ाइल एडिट करें (सबसे तेज़)
1. संबंधित `.txt` फ़ाइल को Notepad / VS Code / GitHub मोबाइल ऐप में खोलें।
2. नई आरती जोड़ने के लिए नीचे इस तरह लिखें:
   ```text
   === !! नई आरती का नाम !! ===

   पहली पंक्ति
   दूसरी पंक्ति

   तीसरी पंक्ति
   चौथी पंक्ति
   ```
   - हर अंतरे (stanza) के बीच **एक खाली लाइन** छोड़ें।
   - किसी पद को हाइलाइट करने के लिए उसके ऊपर `[highlight]` और बोल्ड करने के लिए `[bold]` लिख सकते हैं।
3. Save करें — वेबसाइट पर नई आरती, Search और Quick-Jump बटन अपने आप जुड़ जाएंगे!

### तरीका B — Microsoft Word (`.docx`) फ़ाइल से आरती जोड़ें
1. Word में आरती लिखें (शीर्षक को **Heading 1 / Heading 2** या `=== आरती का नाम ===` लिखें) और `.docx` सेव करें।
2. उस `.docx` फ़ाइल को `content/aarti/` फ़ोल्डर में रखें (जैसे `content/aarti/laxmi-aarti.docx`)।
3. `content/aarti/manifest.json` खोलें और जिस पेज पर दिखाना है वहाँ जोड़ दें:
   ```json
   "sangrah": [
     "content/aarti/sangrah.txt",
     "content/aarti/laxmi-aarti.docx"
   ]
   ```
   *(चाहें तो किसी `.docx` को तेज़ लोडिंग के लिए `tools/docx-to-aarti.bat` पर Drag & Drop करके `.txt` में भी बदल सकते हैं।)*

---

## 2. गैलरी में नई फोटो या `gurudev.jpg` जोड़ना और साइज़ कम करना

1. फोटो को `gallery/` फ़ोल्डर में डालें (जैसे `gallery/gurudev.jpg` या `gallery/diwali-5.jpg`)।
   - **`gurudev.jpg` के लिए** कोई कोड बदलने की ज़रूरत नहीं — जैसे ही आप `gallery/gurudev.jpg` डालेंगे, वह गैलरी में अपने आप दिखने लगेगी!
2. नई भारी फोटो का साइज़ कम करने के लिए **`tools/optimize-gallery.bat`** पर डबल-क्लिक करें (यह अपने आप बड़ी फ़ाइलों को ~150–300 KB में ऑप्टिमाइज़ कर देगा)।
3. नई फोटो को गैलरी में दिखाने के लिए `content/gallery.json` खोलें और अपनी कैटेगरी में एक लाइन जोड़ दें:
   ```json
   { "src": "gallery/diwali-5.jpg", "caption": "दीपावली दीप प्रज्वलन" }
   ```
4. वॉलपेपर जोड़ने के लिए `content/gallery.json` के `"wallpapers"` हिस्से में नई एंट्री जोड़ दें।

---

## 3. स्वागत ध्वनि (`shankh.mp3` / जय श्री राम) जोड़ना

- बस अपनी ऑडियो फ़ाइल का नाम **`shankh.mp3`** रखें और मुख्य फ़ोल्डर (जहाँ `index.html` है) में डाल दें।
- या अगर फ़ाइल का नाम अलग है (जैसे `jaishreeram.mp3`), तो `content/site-config.json` में `"welcomeAudio": "jaishreeram.mp3"` लिख दें।
- वेबसाइट खुलते ही (या पहली क्लिक पर) वह ध्वनि अपने आप बजने लगेगी।

---

## 4. भजन, पर्व और दर्शन समय बदलना

- **भजन / कथाएँ:** `content/bhajan.json` एडिट करें।
- **पर्व एवं त्योहार:** `content/parv.json` एडिट करें।
- **मंदिर का नाम, दर्शन समय, Instagram / Facebook / Maps लिंक:** `content/site-config.json` एडिट करें — बदलाव अपने आप सभी पेजों के Header, Home और Footer में लागू हो जाएगा।

---

## 5. भविष्य में Razorpay Donation या Login कैसे जोड़ें

- `js/components.js` और `content/site-config.json` में `futureFeatures` पहले से तैयार है:
  - जब Razorpay Payment Page / Donation पेज तैयार हो, तो `content/site-config.json` में बस इतना बदलें:
    ```json
    "futureFeatures": {
      "enableLogin": false,
      "enableDonation": true,
      "donationLabel": "दान सेवा",
      "donationUrl": "https://rzp.io/l/your-link"
    }
    ```
  - Navbar में हर पेज पर अपने आप **"दान सेवा"** बटन जुड़ जाएगा।

---

## 6. कंप्यूटर पर वेबसाइट Preview कैसे देखें

- मुख्य फ़ोल्डर में मौजूद **`preview.bat`** पर डबल-क्लिक करें।
- ब्राउज़र में `http://localhost:8080/` खुल जाएगा जहाँ आप सभी बदलाव तुरंत चेक कर सकते हैं (इंटरनेट या किसी एक्स्ट्रा सॉफ्टवेयर की ज़रूरत नहीं)।
