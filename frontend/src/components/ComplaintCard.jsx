
import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import { useLanguage } from "./LanguageContext";

const translations = {
    English: {
        untitled: "Untitled complaint",
        priority: {
            Low: "Low",
            Medium: "Medium",
            High: "High",
            Critical: "Critical"
        },
        category: "AI Category",
        notClassified: "Not classified",
        department: "Assigned Department",
        awaiting: "Awaiting assignment",
        location: "Location",
        unavailable: "Location unavailable",
        status: "Current Status",
        details: "View Details"
    },
    Telugu: {
        untitled: "శీర్షిక లేని ఫిర్యాదు",
        priority: {
            Low: "తక్కువ",
            Medium: "మధ్యస్థం",
            High: "అధికం",
            Critical: "అత్యవసరం"
        },
        category: "AI వర్గం",
        notClassified: "వర్గీకరించబడలేదు",
        department: "కేటాయించిన శాఖ",
        awaiting: "కేటాయింపు కోసం వేచి ఉంది",
        location: "ప్రదేశం",
        unavailable: "ప్రదేశం అందుబాటులో లేదు",
        status: "ప్రస్తుత స్థితి",
        details: "వివరాలు చూడండి"
    },
    Hindi: {
        untitled: "बिना शीर्षक की शिकायत",
        priority: {
            Low: "कम",
            Medium: "मध्यम",
            High: "उच्च",
            Critical: "अत्यंत आवश्यक"
        },
        category: "AI श्रेणी",
        notClassified: "वर्गीकृत नहीं",
        department: "संबंधित विभाग",
        awaiting: "विभाग आवंटन की प्रतीक्षा",
        location: "स्थान",
        unavailable: "स्थान उपलब्ध नहीं",
        status: "वर्तमान स्थिति",
        details: "विवरण देखें"
    },
    Tamil: {
        untitled: "தலைப்பில்லாத புகார்",
        priority: {
            Low: "குறைவு",
            Medium: "நடுத்தரம்",
            High: "அதிகம்",
            Critical: "மிக அவசரம்"
        },
        category: "AI வகை",
        notClassified: "வகைப்படுத்தப்படவில்லை",
        department: "ஒதுக்கப்பட்ட துறை",
        awaiting: "துறை ஒதுக்கீட்டிற்காக காத்திருக்கிறது",
        location: "இடம்",
        unavailable: "இடம் கிடைக்கவில்லை",
        status: "தற்போதைய நிலை",
        details: "விவரங்களைக் காண்க"
    },
    Kannada: {
        untitled: "ಶೀರ್ಷಿಕೆ ಇಲ್ಲದ ದೂರು",
        priority: {
            Low: "ಕಡಿಮೆ",
            Medium: "ಮಧ್ಯಮ",
            High: "ಹೆಚ್ಚು",
            Critical: "ತುರ್ತು"
        },
        category: "AI ವರ್ಗ",
        notClassified: "ವರ್ಗೀಕರಿಸಲಾಗಿಲ್ಲ",
        department: "ನಿಯೋಜಿಸಲಾದ ಇಲಾಖೆ",
        awaiting: "ನಿಯೋಜನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
        location: "ಸ್ಥಳ",
        unavailable: "ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ",
        status: "ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ",
        details: "ವಿವರಗಳನ್ನು ನೋಡಿ"
    },
    Malayalam: {
        untitled: "തലക്കെട്ടില്ലാത്ത പരാതി",
        priority: {
            Low: "കുറവ്",
            Medium: "ഇടത്തരം",
            High: "ഉയർന്നത്",
            Critical: "അടിയന്തിരം"
        },
        category: "AI വിഭാഗം",
        notClassified: "വർഗ്ഗീകരിച്ചിട്ടില്ല",
        department: "നിയോഗിച്ച വകുപ്പ്",
        awaiting: "വകുപ്പ് നിയോഗിക്കുന്നതിനായി കാത്തിരിക്കുന്നു",
        location: "സ്ഥലം",
        unavailable: "സ്ഥലം ലഭ്യമല്ല",
        status: "നിലവിലെ സ്ഥിതി",
        details: "വിശദാംശങ്ങൾ കാണുക"
    },
    Urdu: {
        untitled: "بغیر عنوان کی شکایت",
        priority: {
            Low: "کم",
            Medium: "درمیانہ",
            High: "زیادہ",
            Critical: "انتہائی ضروری"
        },
        category: "AI زمرہ",
        notClassified: "درجہ بندی نہیں کی گئی",
        department: "مقرر کردہ محکمہ",
        awaiting: "محکمے کی تقرری کا انتظار",
        location: "مقام",
        unavailable: "مقام دستیاب نہیں",
        status: "موجودہ حالت",
        details: "تفصیلات دیکھیں"
    }
};

function ComplaintCard({ complaint }) {
    const { language } = useLanguage();
    const t = translations[language] || translations.English;

    const priority = complaint.priority || "Medium";

    return (
        <article className="citizen-complaint-card" dir={language === "Urdu" ? "rtl" : "ltr"}>

            <div className="citizen-card-header">
                <div className="citizen-card-title">
                    <span className="citizen-card-icon">📌</span>
                    <h3>{complaint.title || t.untitled}</h3>
                </div>

                <span className={`citizen-priority citizen-priority-${priority.toLowerCase()}`}>
                    {t.priority[priority] || priority}
                </span>
            </div>

            <div className="citizen-card-info">

                <div className="citizen-info-item">
                    <span className="citizen-info-icon">🤖</span>
                    <div>
                        <small>{t.category}</small>
                        <strong>
                            {complaint.predictedCategory || complaint.category || t.notClassified}
                        </strong>
                    </div>
                </div>

                <div className="citizen-info-item">
                    <span className="citizen-info-icon">🏢</span>
                    <div>
                        <small>{t.department}</small>
                        <strong>
                            {complaint.department || t.awaiting}
                        </strong>
                    </div>
                </div>

                <div className="citizen-info-item">
                    <span className="citizen-info-icon">📍</span>
                    <div>
                        <small>{t.location}</small>
                        <strong>
                            {complaint.location || t.unavailable}
                        </strong>
                    </div>
                </div>

            </div>

            <div className="citizen-card-footer">
                <div className="citizen-card-status">
                    <small>{t.status}</small>
                    <StatusBadge status={complaint.status} />
                </div>

                <Link
                    to={`/complaints/${complaint._id}`}
                    className="citizen-details-button"
                >
                    {t.details} <span>→</span>
                </Link>
            </div>

        </article>
    );
}

export default ComplaintCard;
