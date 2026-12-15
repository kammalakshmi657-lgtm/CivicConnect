
import { useLanguage } from "./LanguageContext";

const statusTranslations = {
    English: {
        Pending: "Pending",
        Assigned: "Assigned",
        "In Progress": "In Progress",
        Resolved: "Resolved",
        Rejected: "Rejected"
    },
    Telugu: {
        Pending: "పెండింగ్‌లో ఉంది",
        Assigned: "కేటాయించబడింది",
        "In Progress": "పనిలో ఉంది",
        Resolved: "పరిష్కరించబడింది",
        Rejected: "తిరస్కరించబడింది"
    },
    Hindi: {
        Pending: "लंबित",
        Assigned: "आवंटित",
        "In Progress": "कार्य प्रगति पर है",
        Resolved: "हल किया गया",
        Rejected: "अस्वीकृत"
    },
    Tamil: {
        Pending: "நிலுவையில் உள்ளது",
        Assigned: "ஒதுக்கப்பட்டது",
        "In Progress": "செயல்பாட்டில் உள்ளது",
        Resolved: "தீர்க்கப்பட்டது",
        Rejected: "நிராகரிக்கப்பட்டது"
    },
    Kannada: {
        Pending: "ಬಾಕಿಯಿದೆ",
        Assigned: "ನಿಯೋಜಿಸಲಾಗಿದೆ",
        "In Progress": "ಪ್ರಗತಿಯಲ್ಲಿದೆ",
        Resolved: "ಪರಿಹರಿಸಲಾಗಿದೆ",
        Rejected: "ತಿರಸ್ಕರಿಸಲಾಗಿದೆ"
    },
    Malayalam: {
        Pending: "തീർപ്പുകൽപ്പിക്കാത്തത്",
        Assigned: "നിയോഗിച്ചു",
        "In Progress": "പുരോഗതിയിലാണ്",
        Resolved: "പരിഹരിച്ചു",
        Rejected: "നിരസിച്ചു"
    },
    Urdu: {
        Pending: "زیر التوا",
        Assigned: "مقرر کیا گیا",
        "In Progress": "کام جاری ہے",
        Resolved: "حل ہو گیا",
        Rejected: "مسترد"
    }
};

function StatusBadge({ status }) {
    const { language } = useLanguage();

    const translations =
        statusTranslations[language] || statusTranslations.English;

    const displayStatus = translations[status] || status;

    const statusClass = (status || "pending")
        .toLowerCase()
        .replace(/\s+/g, "-");

    return (
        <span className={`status-badge ${statusClass}`}>
            {displayStatus}
        </span>
    );
}

export default StatusBadge;
