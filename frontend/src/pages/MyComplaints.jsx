
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ComplaintCard from "../components/ComplaintCard";
import { getComplaints } from "../services/api";
import { useLanguage } from "../components/LanguageContext";

const translations = {
    English: {
        title: "My Complaints",
        description: "Track the status of all your submitted complaints.",
        total: "Total",
        filter: "Filter by Status",
        all: "All Complaints",
        pending: "Pending",
        assigned: "Assigned",
        progress: "In Progress",
        resolved: "Resolved",
        rejected: "Rejected",
        loading: "Loading complaints...",
        wait: "Please wait while your complaints are being loaded.",
        emptyTitle: "No complaints found",
        emptyDesc: "You haven't submitted any complaints yet.",
        create: "Create a Complaint",
        noFilter: "No complaints with this status",
        noFilterDesc: "You don't have any complaints with this status.",
        unable: "Unable to load complaints"
    },

    Telugu: {
        title: "నా ఫిర్యాదులు",
        description: "మీరు సమర్పించిన అన్ని ఫిర్యాదుల స్థితిని తెలుసుకోండి.",
        total: "మొత్తం",
        filter: "స్థితి ఆధారంగా ఫిల్టర్ చేయండి",
        all: "అన్ని ఫిర్యాదులు",
        pending: "పెండింగ్‌లో",
        assigned: "కేటాయించబడింది",
        progress: "పురోగతిలో",
        resolved: "పరిష్కరించబడింది",
        rejected: "తిరస్కరించబడింది",
        loading: "ఫిర్యాదులు లోడ్ అవుతున్నాయి...",
        wait: "మీ ఫిర్యాదులను లోడ్ చేస్తున్నాము. దయచేసి వేచి ఉండండి.",
        emptyTitle: "ఫిర్యాదులు కనుగొనబడలేదు",
        emptyDesc: "మీరు ఇంకా ఎటువంటి ఫిర్యాదును సమర్పించలేదు.",
        create: "ఫిర్యాదును సృష్టించండి",
        noFilter: "ఈ స్థితిలో ఫిర్యాదులు లేవు",
        noFilterDesc: "ఈ స్థితిలో మీకు ఎటువంటి ఫిర్యాదులు లేవు.",
        unable: "ఫిర్యాదులను లోడ్ చేయలేకపోయాము"
    },

    Hindi: {
        title: "मेरी शिकायतें",
        description: "अपनी सभी दर्ज की गई शिकायतों की स्थिति देखें।",
        total: "कुल",
        filter: "स्थिति के अनुसार फ़िल्टर करें",
        all: "सभी शिकायतें",
        pending: "लंबित",
        assigned: "सौंपा गया",
        progress: "प्रगति पर",
        resolved: "हल किया गया",
        rejected: "अस्वीकृत",
        loading: "शिकायतें लोड हो रही हैं...",
        wait: "कृपया प्रतीक्षा करें, आपकी शिकायतें लोड हो रही हैं।",
        emptyTitle: "कोई शिकायत नहीं मिली",
        emptyDesc: "आपने अभी तक कोई शिकायत दर्ज नहीं की है।",
        create: "शिकायत दर्ज करें",
        noFilter: "इस स्थिति में कोई शिकायत नहीं",
        noFilterDesc: "इस स्थिति में आपकी कोई शिकायत नहीं है।",
        unable: "शिकायतें लोड नहीं हो सकीं"
    },

    Tamil: {
        title: "எனது புகார்கள்",
        description: "நீங்கள் சமர்ப்பித்த அனைத்து புகார்களின் நிலையையும் கண்காணிக்கவும்.",
        total: "மொத்தம்",
        filter: "நிலையின் அடிப்படையில் வடிகட்டவும்",
        all: "அனைத்து புகார்கள்",
        pending: "நிலுவையில்",
        assigned: "ஒதுக்கப்பட்டது",
        progress: "செயல்பாட்டில்",
        resolved: "தீர்க்கப்பட்டது",
        rejected: "நிராகரிக்கப்பட்டது",
        loading: "புகார்கள் ஏற்றப்படுகின்றன...",
        wait: "உங்கள் புகார்கள் ஏற்றப்படும் வரை காத்திருக்கவும்.",
        emptyTitle: "புகார்கள் எதுவும் இல்லை",
        emptyDesc: "நீங்கள் இதுவரை எந்தப் புகாரையும் சமர்ப்பிக்கவில்லை.",
        create: "புகாரை உருவாக்கவும்",
        noFilter: "இந்த நிலையில் புகார்கள் இல்லை",
        noFilterDesc: "இந்த நிலையில் உங்களுக்கு புகார்கள் எதுவும் இல்லை.",
        unable: "புகார்களை ஏற்ற முடியவில்லை"
    },

    Kannada: {
        title: "ನನ್ನ ದೂರುಗಳು",
        description: "ನೀವು ಸಲ್ಲಿಸಿದ ಎಲ್ಲಾ ದೂರುಗಳ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.",
        total: "ಒಟ್ಟು",
        filter: "ಸ್ಥಿತಿಯ ಪ್ರಕಾರ ಫಿಲ್ಟರ್ ಮಾಡಿ",
        all: "ಎಲ್ಲಾ ದೂರುಗಳು",
        pending: "ಬಾಕಿ ಇರುವವು",
        assigned: "ನಿಯೋಜಿಸಲಾಗಿದೆ",
        progress: "ಪ್ರಗತಿಯಲ್ಲಿದೆ",
        resolved: "ಪರಿಹರಿಸಲಾಗಿದೆ",
        rejected: "ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
        loading: "ದೂರುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
        wait: "ನಿಮ್ಮ ದೂರುಗಳನ್ನು ಲೋಡ್ ಮಾಡುವವರೆಗೆ ಕಾಯಿರಿ.",
        emptyTitle: "ಯಾವುದೇ ದೂರುಗಳು ಕಂಡುಬಂದಿಲ್ಲ",
        emptyDesc: "ನೀವು ಇನ್ನೂ ಯಾವುದೇ ದೂರುಗಳನ್ನು ಸಲ್ಲಿಸಿಲ್ಲ.",
        create: "ದೂರನ್ನು ರಚಿಸಿ",
        noFilter: "ಈ ಸ್ಥಿತಿಯಲ್ಲಿ ಯಾವುದೇ ದೂರುಗಳಿಲ್ಲ",
        noFilterDesc: "ಈ ಸ್ಥಿತಿಯಲ್ಲಿ ನಿಮಗೆ ಯಾವುದೇ ದೂರುಗಳಿಲ್ಲ.",
        unable: "ದೂರುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ"
    },

    Malayalam: {
        title: "എന്റെ പരാതികൾ",
        description: "നിങ്ങൾ സമർപ്പിച്ച എല്ലാ പരാതികളുടെയും സ്ഥിതി പരിശോധിക്കുക.",
        total: "ആകെ",
        filter: "സ്ഥിതി അനുസരിച്ച് ഫിൽട്ടർ ചെയ്യുക",
        all: "എല്ലാ പരാതികളും",
        pending: "തീർപ്പാക്കാത്തവ",
        assigned: "നിയോഗിച്ചു",
        progress: "പുരോഗതിയിൽ",
        resolved: "പരിഹരിച്ചു",
        rejected: "നിരസിച്ചു",
        loading: "പരാതികൾ ലോഡ് ചെയ്യുന്നു...",
        wait: "നിങ്ങളുടെ പരാതികൾ ലോഡ് ചെയ്യുന്നതുവരെ കാത്തിരിക്കുക.",
        emptyTitle: "പരാതികളൊന്നും കണ്ടെത്തിയില്ല",
        emptyDesc: "നിങ്ങൾ ഇതുവരെ പരാതികളൊന്നും സമർപ്പിച്ചിട്ടില്ല.",
        create: "ഒരു പരാതി സൃഷ്ടിക്കുക",
        noFilter: "ഈ സ്ഥിതിയിൽ പരാതികളില്ല",
        noFilterDesc: "ഈ സ്ഥിതിയിൽ നിങ്ങൾക്ക് പരാതികളൊന്നുമില്ല.",
        unable: "പരാതികൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല"
    },

    Urdu: {
        title: "میری شکایات",
        description: "اپنی جمع کرائی گئی تمام شکایات کی صورتحال دیکھیں۔",
        total: "کل",
        filter: "حیثیت کے مطابق فلٹر کریں",
        all: "تمام شکایات",
        pending: "زیر التواء",
        assigned: "تفویض شدہ",
        progress: "جاری",
        resolved: "حل شدہ",
        rejected: "مسترد",
        loading: "شکایات لوڈ ہو رہی ہیں...",
        wait: "براہ کرم انتظار کریں، آپ کی شکایات لوڈ ہو رہی ہیں۔",
        emptyTitle: "کوئی شکایت نہیں ملی",
        emptyDesc: "آپ نے ابھی تک کوئی شکایت جمع نہیں کرائی۔",
        create: "شکایت درج کریں",
        noFilter: "اس حیثیت میں کوئی شکایت نہیں",
        noFilterDesc: "اس حیثیت میں آپ کی کوئی شکایت نہیں ہے۔",
        unable: "شکایات لوڈ نہیں ہو سکیں"
    }
};

function MyComplaints() {
    const { language } = useLanguage();
    const t = translations[language] || translations.English;
    const isUrdu = language === "Urdu";

    const [complaints, setComplaints] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("All");

    const filterLabels = {
        All: t.all,
        Pending: t.pending,
        Assigned: t.assigned,
        "In Progress": t.progress,
        Resolved: t.resolved,
        Rejected: t.rejected
    };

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
                if (active) {
                    setMessage(error.message || t.unable);
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const filteredComplaints =
        filter === "All"
            ? complaints
            : complaints.filter(
                (complaint) => complaint.status === filter
            );

    return (
        <>
            <Navbar />

            <div className="page-container" dir={isUrdu ? "rtl" : "ltr"}>

                <div className="complaints-page-header">
                    <div>
                        <h1>{t.title}</h1>
                        <p>{t.description}</p>
                    </div>

                    <div className="complaint-count">
                        {t.total}: {complaints.length}
                    </div>
                </div>

                {message && (
                    <div className="admin-message">
                        {message}
                    </div>
                )}

                {!loading && complaints.length > 0 && (
                    <div className="complaint-filter">
                        <label>{t.filter}</label>

                        <select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        >
                            {Object.entries(filterLabels).map(
                                ([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                )
                            )}
                        </select>
                    </div>
                )}

                {loading ? (
                    <div className="admin-empty-state">
                        <h3>{t.loading}</h3>
                        <p>{t.wait}</p>
                    </div>
                ) : complaints.length === 0 ? (
                    <div className="empty-state">
                        <h3>{t.emptyTitle}</h3>
                        <p>{t.emptyDesc}</p>

                        <Link to="/create-complaint">
                            {t.create}
                        </Link>
                    </div>
                ) : filteredComplaints.length === 0 ? (
                    <div className="empty-state">
                        <h3>
                            {t.noFilter}: {filterLabels[filter]}
                        </h3>
                        <p>{t.noFilterDesc}</p>
                    </div>
                ) : (
                    <div className="complaint-grid">
                        {filteredComplaints.map((complaint) => (
                            <ComplaintCard
                                key={complaint._id}
                                complaint={complaint}
                            />
                        ))}
                    </div>
                )}

            </div>
        </>
    );
}

export default MyComplaints;
