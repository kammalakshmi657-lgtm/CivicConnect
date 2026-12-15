
import DashboardVoiceReport from "./DashboardVoiceReport";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ComplaintCard from "../components/ComplaintCard";
import { getComplaints } from "../services/api";
import { useLanguage } from "../components/LanguageContext";

const translations = {
    English: {
        eyebrow: "CITIZEN SERVICES PORTAL",
        welcome: "Welcome back",
        citizen: "Citizen",
        description: "Together, let's make our community better. Track your complaints and stay updated on their progress.",
        report: "Report an Issue",
        language: "Choose your language",
        speak: "Speak your complaint",
        listening: "Listening... Speak now",
        start: "Start speaking",
        stop: "Stop recording",
        placeholder: "Your spoken complaint will appear here...",
        voiceHelp: "Speak in your selected language. Your words will be added to your complaint.",
        activity: "YOUR ACTIVITY",
        overview: "Complaint Overview",
        overviewDesc: "Here's the current status of your reports.",
        total: "Total Complaints",
        pending: "Pending",
        progress: "In Progress",
        resolved: "Resolved",
        informed: "STAY INFORMED",
        recent: "Recent Complaints",
        recentDesc: "Keep track of your latest submissions.",
        viewAll: "View All Complaints →",
        emptyTitle: "No complaints yet",
        emptyDesc: "You haven't reported any civic issues. Start by reporting your first issue.",
        first: "Create Your First Complaint",
        loading: "Loading your dashboard",
        wait: "Please wait while we fetch your complaints.",
        building: "Building a better community",
        unsupported: "Voice recognition is not supported in this browser. Please use Google Chrome.",
        micError: "Unable to access the microphone. Please check microphone permissions.",
        noSpeech: "No speech was detected. Please try again.",
        networkError: "Speech recognition network error. Check your internet connection.",
        genericError: "Voice recognition failed. Please try again.",
        loadError: "Unable to load complaints"
    },

    Telugu: {
        eyebrow: "పౌర సేవల పోర్టల్",
        welcome: "తిరిగి స్వాగతం",
        citizen: "పౌరుడు",
        description: "మన సమాజాన్ని మెరుగుపరచడానికి కలిసి పనిచేద్దాం. మీ ఫిర్యాదులను ట్రాక్ చేయండి మరియు వాటి పురోగతిని తెలుసుకోండి.",
        report: "సమస్యను నివేదించండి",
        language: "మీ భాషను ఎంచుకోండి",
        speak: "మీ ఫిర్యాదును మాట్లాడండి",
        listening: "వింటున్నాము... మాట్లాడండి",
        start: "మాట్లాడటం ప్రారంభించండి",
        stop: "రికార్డింగ్ ఆపండి",
        placeholder: "మీరు మాట్లాడిన ఫిర్యాదు ఇక్కడ కనిపిస్తుంది...",
        voiceHelp: "మీరు ఎంచుకున్న భాషలో మాట్లాడండి. మీ మాటలు ఫిర్యాదులో జోడించబడతాయి.",
        activity: "మీ కార్యకలాపాలు",
        overview: "ఫిర్యాదుల వివరాలు",
        overviewDesc: "మీ ఫిర్యాదుల ప్రస్తుత స్థితిని ఇక్కడ చూడండి.",
        total: "మొత్తం ఫిర్యాదులు",
        pending: "పెండింగ్‌లో",
        progress: "పురోగతిలో",
        resolved: "పరిష్కరించబడినవి",
        informed: "తాజా సమాచారం",
        recent: "ఇటీవలి ఫిర్యాదులు",
        recentDesc: "మీరు సమర్పించిన తాజా ఫిర్యాదులను చూడండి.",
        viewAll: "అన్ని ఫిర్యాదులను చూడండి →",
        emptyTitle: "ఇంకా ఫిర్యాదులు లేవు",
        emptyDesc: "మీరు ఇంకా ఎటువంటి సమస్యను నివేదించలేదు. మీ మొదటి ఫిర్యాదును నమోదు చేయండి.",
        first: "మొదటి ఫిర్యాదును నమోదు చేయండి",
        loading: "మీ డాష్‌బోర్డ్ లోడ్ అవుతోంది",
        wait: "మీ ఫిర్యాదుల వివరాలను తీసుకువస్తున్నాము.",
        building: "మెరుగైన సమాజం కోసం కలిసి పనిచేద్దాం",
        unsupported: "ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. Google Chrome ఉపయోగించండి.",
        micError: "మైక్రోఫోన్‌ను ఉపయోగించలేకపోయాము. అనుమతులను తనిఖీ చేయండి.",
        noSpeech: "మీ మాటలు గుర్తించబడలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.",
        networkError: "వాయిస్ గుర్తింపు నెట్‌వర్క్ సమస్య. ఇంటర్నెట్‌ను తనిఖీ చేయండి.",
        genericError: "వాయిస్ గుర్తింపు విఫలమైంది. మళ్లీ ప్రయత్నించండి.",
        loadError: "ఫిర్యాదులను లోడ్ చేయలేకపోయాము"
    },

    Hindi: {
        eyebrow: "नागरिक सेवा पोर्टल",
        welcome: "वापसी पर स्वागत है",
        citizen: "नागरिक",
        description: "आइए मिलकर अपने समुदाय को बेहतर बनाएं। अपनी शिकायतों को ट्रैक करें और उनकी प्रगति जानें।",
        report: "समस्या दर्ज करें",
        language: "अपनी भाषा चुनें",
        speak: "अपनी शिकायत बोलें",
        listening: "सुन रहे हैं... बोलिए",
        start: "बोलना शुरू करें",
        stop: "रिकॉर्डिंग रोकें",
        placeholder: "आपकी बोली गई शिकायत यहाँ दिखाई देगी...",
        voiceHelp: "अपनी चुनी हुई भाषा में बोलें। आपके शब्द शिकायत में जोड़े जाएंगे।",
        activity: "आपकी गतिविधि",
        overview: "शिकायतों का विवरण",
        overviewDesc: "आपकी शिकायतों की वर्तमान स्थिति यहाँ है।",
        total: "कुल शिकायतें",
        pending: "लंबित",
        progress: "प्रगति पर",
        resolved: "हल की गई",
        informed: "जानकारी प्राप्त करें",
        recent: "हाल की शिकायतें",
        recentDesc: "अपनी हाल की शिकायतों पर नज़र रखें।",
        viewAll: "सभी शिकायतें देखें →",
        emptyTitle: "अभी कोई शिकायत नहीं",
        emptyDesc: "आपने अभी तक कोई नागरिक समस्या दर्ज नहीं की है। अपनी पहली समस्या दर्ज करें।",
        first: "अपनी पहली शिकायत दर्ज करें",
        loading: "आपका डैशबोर्ड लोड हो रहा है",
        wait: "कृपया प्रतीक्षा करें। हम आपकी शिकायतें प्राप्त कर रहे हैं।",
        building: "बेहतर समुदाय का निर्माण",
        unsupported: "इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। Google Chrome का उपयोग करें।",
        micError: "माइक्रोफ़ोन उपलब्ध नहीं है। इसकी अनुमति जाँचें।",
        noSpeech: "कोई आवाज़ नहीं मिली। कृपया फिर कोशिश करें।",
        networkError: "वॉइस पहचान में नेटवर्क समस्या है। इंटरनेट जाँचें।",
        genericError: "वॉइस पहचान विफल हुई। कृपया फिर कोशिश करें।",
        loadError: "शिकायतें लोड नहीं हो सकीं"
    },

    Tamil: {
        eyebrow: "குடிமக்கள் சேவை தளம்",
        welcome: "மீண்டும் வரவேற்கிறோம்",
        citizen: "குடிமகன்",
        description: "நமது சமூகத்தை மேம்படுத்த ஒன்றிணைவோம். உங்கள் புகார்களைக் கண்காணித்து அவற்றின் முன்னேற்றத்தை அறியுங்கள்.",
        report: "பிரச்சினையைப் புகாரளிக்கவும்",
        language: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
        speak: "உங்கள் புகாரைப் பேசுங்கள்",
        listening: "கேட்கிறோம்... பேசுங்கள்",
        start: "பேசத் தொடங்குங்கள்",
        stop: "பதிவை நிறுத்துங்கள்",
        placeholder: "நீங்கள் பேசும் புகார் இங்கே தோன்றும்...",
        voiceHelp: "தேர்ந்தெடுத்த மொழியில் பேசுங்கள். உங்கள் வார்த்தைகள் புகாரில் சேர்க்கப்படும்.",
        activity: "உங்கள் செயல்பாடுகள்",
        overview: "புகார் விவரங்கள்",
        overviewDesc: "உங்கள் புகார்களின் தற்போதைய நிலை இங்கே உள்ளது.",
        total: "மொத்த புகார்கள்",
        pending: "நிலுவையில்",
        progress: "செயல்பாட்டில்",
        resolved: "தீர்க்கப்பட்டவை",
        informed: "தகவல்களைப் பெறுங்கள்",
        recent: "சமீபத்திய புகார்கள்",
        recentDesc: "உங்கள் சமீபத்திய புகார்களைக் கண்காணிக்கவும்.",
        viewAll: "அனைத்து புகார்களையும் காண்க →",
        emptyTitle: "இதுவரை புகார்கள் இல்லை",
        emptyDesc: "நீங்கள் இன்னும் எந்தப் பிரச்சினையையும் புகாரளிக்கவில்லை. உங்கள் முதல் புகாரைப் பதிவு செய்யுங்கள்.",
        first: "முதல் புகாரைப் பதிவு செய்யுங்கள்",
        loading: "உங்கள் டாஷ்போர்டு ஏற்றப்படுகிறது",
        wait: "உங்கள் புகார்களைப் பெறுகிறோம். காத்திருக்கவும்.",
        building: "சிறந்த சமூகத்தை உருவாக்குவோம்",
        unsupported: "இந்த உலாவியில் குரல் அடையாளம் காண முடியாது. Google Chrome பயன்படுத்தவும்.",
        micError: "மைக்ரோஃபோனை அணுக முடியவில்லை. அனுமதியைச் சரிபார்க்கவும்.",
        noSpeech: "குரல் கண்டறியப்படவில்லை. மீண்டும் முயற்சிக்கவும்.",
        networkError: "குரல் அடையாளம் காண்பதில் இணையப் பிரச்சினை. இணையத்தைச் சரிபார்க்கவும்.",
        genericError: "குரல் அடையாளம் தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும்.",
        loadError: "புகார்களை ஏற்ற முடியவில்லை"
    },

    Kannada: {
        eyebrow: "ನಾಗರಿಕ ಸೇವಾ ಪೋರ್ಟಲ್",
        welcome: "ಮರಳಿ ಸ್ವಾಗತ",
        citizen: "ನಾಗರಿಕ",
        description: "ನಮ್ಮ ಸಮುದಾಯವನ್ನು ಉತ್ತಮಗೊಳಿಸಲು ಒಟ್ಟಾಗಿ ಕೆಲಸ ಮಾಡೋಣ. ನಿಮ್ಮ ದೂರುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅವುಗಳ ಪ್ರಗತಿಯನ್ನು ತಿಳಿಯಿರಿ.",
        report: "ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿ",
        language: "ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
        speak: "ನಿಮ್ಮ ದೂರನ್ನು ಮಾತನಾಡಿ",
        listening: "ಕೇಳುತ್ತಿದ್ದೇವೆ... ಮಾತನಾಡಿ",
        start: "ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ",
        stop: "ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ",
        placeholder: "ನೀವು ಮಾತನಾಡಿದ ದೂರು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ...",
        voiceHelp: "ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ. ನಿಮ್ಮ ಮಾತುಗಳನ್ನು ದೂರಿನಲ್ಲಿ ಸೇರಿಸಲಾಗುತ್ತದೆ.",
        activity: "ನಿಮ್ಮ ಚಟುವಟಿಕೆಗಳು",
        overview: "ದೂರುಗಳ ವಿವರ",
        overviewDesc: "ನಿಮ್ಮ ದೂರುಗಳ ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ ಇಲ್ಲಿದೆ.",
        total: "ಒಟ್ಟು ದೂರುಗಳು",
        pending: "ಬಾಕಿ ಇರುವವು",
        progress: "ಪ್ರಗತಿಯಲ್ಲಿದೆ",
        resolved: "ಪರಿಹರಿಸಲಾಗಿದೆ",
        informed: "ಮಾಹಿತಿ ಪಡೆಯಿರಿ",
        recent: "ಇತ್ತೀಚಿನ ದೂರುಗಳು",
        recentDesc: "ನಿಮ್ಮ ಇತ್ತೀಚಿನ ದೂರುಗಳನ್ನು ಗಮನಿಸಿ.",
        viewAll: "ಎಲ್ಲಾ ದೂರುಗಳನ್ನು ವೀಕ್ಷಿಸಿ →",
        emptyTitle: "ಇನ್ನೂ ಯಾವುದೇ ದೂರುಗಳಿಲ್ಲ",
        emptyDesc: "ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿಲ್ಲ. ನಿಮ್ಮ ಮೊದಲ ದೂರನ್ನು ಸಲ್ಲಿಸಿ.",
        first: "ನಿಮ್ಮ ಮೊದಲ ದೂರನ್ನು ಸಲ್ಲಿಸಿ",
        loading: "ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ",
        wait: "ನಿಮ್ಮ ದೂರುಗಳನ್ನು ಪಡೆಯುತ್ತಿದ್ದೇವೆ. ದಯವಿಟ್ಟು ಕಾಯಿರಿ.",
        building: "ಉತ್ತಮ ಸಮುದಾಯವನ್ನು ನಿರ್ಮಿಸೋಣ",
        unsupported: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. Google Chrome ಬಳಸಿ.",
        micError: "ಮೈಕ್ರೊಫೋನ್ ಬಳಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಅನುಮತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
        noSpeech: "ಯಾವುದೇ ಧ್ವನಿ ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        networkError: "ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಯಲ್ಲಿ ನೆಟ್‌ವರ್ಕ್ ಸಮಸ್ಯೆ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ.",
        genericError: "ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ವಿಫಲವಾಗಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        loadError: "ದೂರುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ"
    },

    Malayalam: {
        eyebrow: "പൗര സേവന പോർട്ടൽ",
        welcome: "തിരികെ സ്വാഗതം",
        citizen: "പൗരൻ",
        description: "നമ്മുടെ സമൂഹത്തെ മെച്ചപ്പെടുത്താൻ ഒരുമിച്ച് പ്രവർത്തിക്കാം. നിങ്ങളുടെ പരാതികൾ പിന്തുടരുകയും അവയുടെ പുരോഗതി അറിയുകയും ചെയ്യുക.",
        report: "ഒരു പ്രശ്നം റിപ്പോർട്ട് ചെയ്യുക",
        language: "നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക",
        speak: "നിങ്ങളുടെ പരാതി സംസാരിക്കുക",
        listening: "കേൾക്കുന്നു... സംസാരിക്കൂ",
        start: "സംസാരിക്കാൻ തുടങ്ങുക",
        stop: "റെക്കോർഡിംഗ് നിർത്തുക",
        placeholder: "നിങ്ങൾ സംസാരിച്ച പരാതി ഇവിടെ കാണിക്കും...",
        voiceHelp: "നിങ്ങൾ തിരഞ്ഞെടുത്ത ഭാഷയിൽ സംസാരിക്കുക. നിങ്ങളുടെ വാക്കുകൾ പരാതിയിൽ ചേർക്കും.",
        activity: "നിങ്ങളുടെ പ്രവർത്തനങ്ങൾ",
        overview: "പരാതികളുടെ അവലോകനം",
        overviewDesc: "നിങ്ങളുടെ പരാതികളുടെ നിലവിലെ സ്ഥിതി ഇവിടെ കാണാം.",
        total: "ആകെ പരാതികൾ",
        pending: "തീർപ്പാക്കാത്തവ",
        progress: "പുരോഗതിയിൽ",
        resolved: "പരിഹരിച്ചത്",
        informed: "വിവരങ്ങൾ അറിയുക",
        recent: "സമീപകാല പരാതികൾ",
        recentDesc: "നിങ്ങളുടെ ഏറ്റവും പുതിയ പരാതികൾ പിന്തുടരുക.",
        viewAll: "എല്ലാ പരാതികളും കാണുക →",
        emptyTitle: "പരാതികളൊന്നുമില്ല",
        emptyDesc: "നിങ്ങൾ ഇതുവരെ ഒരു പ്രശ്നവും റിപ്പോർട്ട് ചെയ്തിട്ടില്ല. നിങ്ങളുടെ ആദ്യ പരാതി സമർപ്പിക്കുക.",
        first: "ആദ്യ പരാതി സമർപ്പിക്കുക",
        loading: "നിങ്ങളുടെ ഡാഷ്ബോർഡ് ലോഡ് ചെയ്യുന്നു",
        wait: "നിങ്ങളുടെ പരാതികൾ ലഭ്യമാക്കുന്നു. കാത്തിരിക്കുക.",
        building: "മികച്ച സമൂഹം നിർമ്മിക്കാം",
        unsupported: "ഈ ബ്രൗസറിൽ ശബ്ദ തിരിച്ചറിയൽ ലഭ്യമല്ല. Google Chrome ഉപയോഗിക്കുക.",
        micError: "മൈക്രോഫോൺ ഉപയോഗിക്കാൻ കഴിയുന്നില്ല. അനുമതികൾ പരിശോധിക്കുക.",
        noSpeech: "ശബ്ദം കണ്ടെത്തിയില്ല. വീണ്ടും ശ്രമിക്കുക.",
        networkError: "ശബ്ദ തിരിച്ചറിയലിൽ നെറ്റ്‌വർക്ക് പ്രശ്നമുണ്ട്. ഇന്റർനെറ്റ് പരിശോധിക്കുക.",
        genericError: "ശബ്ദ തിരിച്ചറിയൽ പരാജയപ്പെട്ടു. വീണ്ടും ശ്രമിക്കുക.",
        loadError: "പരാതികൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല"
    },

    Urdu: {
        eyebrow: "شہری خدمات کا پورٹل",
        welcome: "واپس خوش آمدید",
        citizen: "شہری",
        description: "آئیے مل کر اپنی کمیونٹی کو بہتر بنائیں۔ اپنی شکایات دیکھیں اور ان کی پیش رفت سے باخبر رہیں۔",
        report: "مسئلہ رپورٹ کریں",
        language: "اپنی زبان منتخب کریں",
        speak: "اپنی شکایت بولیں",
        listening: "سن رہے ہیں... بولیں",
        start: "بولنا شروع کریں",
        stop: "ریکارڈنگ روکیں",
        placeholder: "آپ کی بولی گئی شکایت یہاں ظاہر ہوگی...",
        voiceHelp: "اپنی منتخب زبان میں بات کریں۔ آپ کے الفاظ شکایت میں شامل کیے جائیں گے۔",
        activity: "آپ کی سرگرمیاں",
        overview: "شکایات کا جائزہ",
        overviewDesc: "آپ کی شکایات کی موجودہ صورتحال یہاں ہے۔",
        total: "کل شکایات",
        pending: "زیر التواء",
        progress: "جاری",
        resolved: "حل شدہ",
        informed: "باخبر رہیں",
        recent: "حالیہ شکایات",
        recentDesc: "اپنی تازہ شکایات پر نظر رکھیں۔",
        viewAll: "تمام شکایات دیکھیں →",
        emptyTitle: "ابھی کوئی شکایت نہیں",
        emptyDesc: "آپ نے ابھی تک کوئی شہری مسئلہ رپورٹ نہیں کیا۔ اپنی پہلی شکایت درج کریں۔",
        first: "اپنی پہلی شکایت درج کریں",
        loading: "آپ کا ڈیش بورڈ لوڈ ہو رہا ہے",
        wait: "ہم آپ کی شکایات حاصل کر رہے ہیں۔ براہ کرم انتظار کریں۔",
        building: "ایک بہتر معاشرہ بنائیں",
        unsupported: "اس براؤزر میں آواز کی شناخت دستیاب نہیں۔ Google Chrome استعمال کریں۔",
        micError: "مائیکروفون تک رسائی ممکن نہیں۔ اجازتیں چیک کریں۔",
        noSpeech: "کوئی آواز نہیں ملی۔ دوبارہ کوشش کریں۔",
        networkError: "آواز کی شناخت میں نیٹ ورک کا مسئلہ ہے۔ انٹرنیٹ چیک کریں۔",
        genericError: "آواز کی شناخت ناکام ہوگئی۔ دوبارہ کوشش کریں۔",
        loadError: "شکایات لوڈ نہیں ہو سکیں"
    }
};

const speechLanguages = {
    English: "en-IN",
    Telugu: "te-IN",
    Hindi: "hi-IN",
    Tamil: "ta-IN",
    Kannada: "kn-IN",
    Malayalam: "ml-IN",
    Urdu: "ur-IN"
};

function UserDashboard() {
    const { language, changeLanguage } = useLanguage();
    const t = translations[language] || translations.English;
    const speechLanguage = speechLanguages[language] || "en-IN";
    const isUrdu = language === "Urdu";

    const [complaints, setComplaints] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    const [voiceText, setVoiceText] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [voiceError, setVoiceError] = useState("");

    const recognitionRef = useRef(null);

    let user = {};

    try {
        user = JSON.parse(localStorage.getItem("user")) || {};
    } catch {
        user = {};
    }

    useEffect(() => {
        let active = true;

        getComplaints()
            .then((data) => {
                if (active) {
                    setComplaints(Array.isArray(data) ? data : []);
                    setMessage("");
                }
            })
            .catch((error) => {
                console.error("Dashboard error:", error);

                if (active) {
                    setMessage(error.message || t.loadError);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onend = null;
                recognitionRef.current.stop();
                recognitionRef.current = null;
            }
        };
    }, []);

    const saveVoiceDraft = (text, selectedLanguage = speechLanguage) => {
        const draft = {
            description: text,
            language: selectedLanguage
        };

        sessionStorage.setItem(
            "civicconnect_voice_draft",
            JSON.stringify(draft)
        );
    };

    const handleLanguageChange = (value) => {
        if (recognitionRef.current) {
            recognitionRef.current.onend = null;
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }

        setIsListening(false);
        setVoiceError("");

        changeLanguage(value);

        if (voiceText.trim()) {
            saveVoiceDraft(voiceText, speechLanguages[value] || "en-IN");
        }
    };

    const startVoiceRecognition = () => {
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setVoiceError(t.unsupported);
            return;
        }

        setVoiceError("");

        if (recognitionRef.current) {
            recognitionRef.current.onend = null;
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }

        const recognition = new SpeechRecognition();

        recognition.lang = speechLanguage;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            setIsListening(true);
            setVoiceError("");
        };

        recognition.onresult = (event) => {
            let transcript = "";

            for (let i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript + " ";
            }

            transcript = transcript.trim();

            if (transcript) {
                setVoiceText(transcript);
                saveVoiceDraft(transcript);
            }
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);

            if (
                event.error === "not-allowed" ||
                event.error === "service-not-allowed" ||
                event.error === "audio-capture"
            ) {
                setVoiceError(t.micError);
            } else if (event.error === "no-speech") {
                setVoiceError(t.noSpeech);
            } else if (event.error === "network") {
                setVoiceError(t.networkError);
            } else if (event.error !== "aborted") {
                setVoiceError(t.genericError);
            }

            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);

            if (recognitionRef.current === recognition) {
                recognitionRef.current = null;
            }
        };

        recognitionRef.current = recognition;

        try {
            recognition.start();
        } catch (error) {
            console.error("Unable to start recognition:", error);
            setIsListening(false);
            setVoiceError(t.genericError);
            recognitionRef.current = null;
        }
    };

    const stopVoiceRecognition = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }

        setIsListening(false);
    };

    const handleVoiceTextChange = (value) => {
        setVoiceText(value);
        saveVoiceDraft(value);
    };

    const pendingCount = complaints.filter(
        (c) => c.status === "Pending"
    ).length;

    const progressCount = complaints.filter(
        (c) => c.status === "In Progress"
    ).length;

    const resolvedCount = complaints.filter(
        (c) => c.status === "Resolved"
    ).length;

    const stats = [
        {
            label: t.total,
            value: complaints.length,
            icon: "📋",
            color: "blue"
        },
        {
            label: t.pending,
            value: pendingCount,
            icon: "⏳",
            color: "orange"
        },
        {
            label: t.progress,
            value: progressCount,
            icon: "🔄",
            color: "purple"
        },
        {
            label: t.resolved,
            value: resolvedCount,
            icon: "✓",
            color: "green"
        }
    ];

    return (
        <>
            <Navbar />

            <main
                className="page-container citizen-dashboard"
                dir={isUrdu ? "rtl" : "ltr"}
            >
                <section className="citizen-welcome">
                    <div className="citizen-welcome-content">

                        <span className="citizen-eyebrow">
                            {t.eyebrow}
                        </span>

                        <h1>
                            {t.welcome}, {user?.name || t.citizen}! 👋
                        </h1>

                        <p>{t.description}</p>

                        <div
                            style={{
                                marginTop: "22px",
                                marginBottom: "20px",
                                maxWidth: "560px",
                                padding: "16px",
                                borderRadius: "14px",
                                background: "rgba(255,255,255,0.10)",
                                border: "1px solid rgba(255,255,255,0.18)"
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: "12px",
                                    flexWrap: "wrap",
                                    marginBottom: "12px"
                                }}
                            >
                                <label
                                    style={{
                                        color: "#ffffff",
                                        fontWeight: "600",
                                        fontSize: "14px"
                                    }}
                                >
                                    {t.language}
                                </label>

                                <select
                                    value={language}
                                    onChange={(e) =>
                                        handleLanguageChange(e.target.value)
                                    }
                                    style={{
                                        padding: "9px 13px",
                                        borderRadius: "8px",
                                        border: "1px solid #d7e6df",
                                        background: "#ffffff",
                                        color: "#173f38",
                                        fontSize: "14px",
                                        fontWeight: "600",
                                        cursor: "pointer",
                                        outline: "none"
                                    }}
                                >
                                    <option value="English">English</option>
                                    <option value="Telugu">తెలుగు</option>
                                    <option value="Hindi">हिन्दी</option>
                                    <option value="Tamil">தமிழ்</option>
                                    <option value="Kannada">ಕನ್ನಡ</option>
                                    <option value="Malayalam">മലയാളം</option>
                                    <option value="Urdu">اردو</option>
                                </select>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "12px",
                                    flexWrap: "wrap"
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={
                                        isListening
                                            ? stopVoiceRecognition
                                            : startVoiceRecognition
                                    }
                                    style={{
                                        border: "none",
                                        borderRadius: "9px",
                                        padding: "11px 17px",
                                        background: isListening ? "#dc4545" : "#13a99e",
                                        color: "#ffffff",
                                        fontWeight: "700",
                                        fontSize: "14px",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px"
                                    }}
                                >
                                    <span style={{ fontSize: "18px" }}>
                                        {isListening ? "⏹" : "🎙️"}
                                    </span>

                                    {isListening ? t.stop : t.start}
                                </button>

                                <span
                                    style={{
                                        color: "#e0f2ef",
                                        fontSize: "13px"
                                    }}
                                >
                                    {isListening ? t.listening : t.speak}
                                </span>
                            </div>

                            <textarea
                                value={voiceText}
                                onChange={(e) =>
                                    handleVoiceTextChange(e.target.value)
                                }
                                placeholder={t.placeholder}
                                rows={3}
                                style={{
                                    width: "100%",
                                    boxSizing: "border-box",
                                    marginTop: "13px",
                                    padding: "11px 13px",
                                    borderRadius: "9px",
                                    border: "1px solid #d7e6df",
                                    background: "#ffffff",
                                    color: "#173f38",
                                    fontSize: "14px",
                                    resize: "vertical",
                                    outline: "none"
                                }}
                            />

                            <small
                                style={{
                                    display: "block",
                                    marginTop: "7px",
                                    color: "#d7e9e5",
                                    fontSize: "12px",
                                    lineHeight: "1.5"
                                }}
                            >
                                {t.voiceHelp}
                            </small>

                            {voiceError && (
                                <p
                                    style={{
                                        color: "#ffe0df",
                                        fontSize: "13px",
                                        marginTop: "9px"
                                    }}
                                >
                                    {voiceError}
                                </p>
                            )}
                        </div>

                        <Link
                            to="/create-complaint"
                            className="citizen-primary-button"
                            onClick={() => saveVoiceDraft(voiceText)}
                        >
                            <span>＋</span> {t.report}
                        </Link>

                    </div>

                    <div className="citizen-welcome-decoration">
                        <span>🏙️</span>
                        <small>{t.building}</small>
                    </div>
                </section>

                {message && (
                    <div className="admin-message">
                        {message}
                    </div>
                )}

                {loading ? (
                    <div className="citizen-loading">
                        <div className="citizen-loader"></div>
                        <h3>{t.loading}</h3>
                        <p>{t.wait}</p>
                    </div>
                ) : (
                    <>
                        <section className="citizen-stats-section">
                            <div className="citizen-section-heading">
                                <div>
                                    <span className="citizen-eyebrow">
                                        {t.activity}
                                    </span>

                                    <h2>{t.overview}</h2>
                                    <p>{t.overviewDesc}</p>
                                </div>
                            </div>

                            <div className="citizen-stats-grid">
                                {stats.map((stat) => (
                                    <div
                                        className={`citizen-stat-card ${stat.color}`}
                                        key={stat.label}
                                    >
                                        <div className="citizen-stat-top">
                                            <span>{stat.label}</span>

                                            <div className="citizen-stat-icon">
                                                {stat.icon}
                                            </div>
                                        </div>

                                        <strong>{stat.value}</strong>
                                        <small>{stat.label}</small>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="citizen-recent-section">
                            <div className="citizen-section-heading recent-heading">
                                <div>
                                    <span className="citizen-eyebrow">
                                        {t.informed}
                                    </span>

                                    <h2>{t.recent}</h2>
                                    <p>{t.recentDesc}</p>
                                </div>

                                {complaints.length > 0 && (
                                    <Link
                                        to="/my-complaints"
                                        className="citizen-view-all"
                                    >
                                        {t.viewAll}
                                    </Link>
                                )}
                            </div>

                            {complaints.length === 0 ? (
                                <div className="citizen-empty-state">
                                    <div className="citizen-empty-icon">
                                        📝
                                    </div>

                                    <h3>{t.emptyTitle}</h3>
                                    <p>{t.emptyDesc}</p>

                                    <Link
                                        to="/create-complaint"
                                        className="citizen-primary-button"
                                        onClick={() =>
                                            saveVoiceDraft(voiceText)
                                        }
                                    >
                                        {t.first}
                                    </Link>

                                    <DashboardVoiceReport />
                                </div>
                            ) : (
                                <div className="complaint-grid citizen-complaint-grid">
                                    {complaints.slice(0, 3).map((complaint) => (
                                        <ComplaintCard
                                            key={complaint._id}
                                            complaint={complaint}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </main>
        </>
    );
}

export default UserDashboard;
