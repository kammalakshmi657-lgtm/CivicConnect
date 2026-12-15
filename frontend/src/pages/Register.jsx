
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../services/api";
import { useLanguage } from "../components/LanguageContext";

const translations = {
    English: {
        createAccount: "Create Account",
        fullName: "Full name",
        email: "Email",
        password: "Password",
        register: "Register",
        already: "Already have an account?",
        login: "Login",
        success: "Registration successful!",
        failed: "Registration failed"
    },
    Telugu: {
        createAccount: "ఖాతాను సృష్టించండి",
        fullName: "పూర్తి పేరు",
        email: "ఇమెయిల్",
        password: "పాస్‌వర్డ్",
        register: "నమోదు చేయండి",
        already: "ఇప్పటికే ఖాతా ఉందా?",
        login: "లాగిన్",
        success: "నమోదు విజయవంతమైంది!",
        failed: "నమోదు విఫలమైంది"
    },
    Hindi: {
        createAccount: "खाता बनाएं",
        fullName: "पूरा नाम",
        email: "ईमेल",
        password: "पासवर्ड",
        register: "रजिस्टर करें",
        already: "क्या आपका पहले से खाता है?",
        login: "लॉगिन",
        success: "पंजीकरण सफल हुआ!",
        failed: "पंजीकरण विफल हुआ"
    },
    Tamil: {
        createAccount: "கணக்கை உருவாக்கவும்",
        fullName: "முழு பெயர்",
        email: "மின்னஞ்சல்",
        password: "கடவுச்சொல்",
        register: "பதிவு செய்யவும்",
        already: "ஏற்கனவே கணக்கு உள்ளதா?",
        login: "உள்நுழைய",
        success: "பதிவு வெற்றிகரமாக முடிந்தது!",
        failed: "பதிவு தோல்வியடைந்தது"
    },
    Kannada: {
        createAccount: "ಖಾತೆಯನ್ನು ರಚಿಸಿ",
        fullName: "ಪೂರ್ಣ ಹೆಸರು",
        email: "ಇಮೇಲ್",
        password: "ಪಾಸ್‌ವರ್ಡ್",
        register: "ನೋಂದಾಯಿಸಿ",
        already: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?",
        login: "ಲಾಗಿನ್",
        success: "ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ!",
        failed: "ನೋಂದಣಿ ವಿಫಲವಾಗಿದೆ"
    },
    Malayalam: {
        createAccount: "അക്കൗണ്ട് സൃഷ്ടിക്കുക",
        fullName: "പൂർണ്ണ പേര്",
        email: "ഇമെയിൽ",
        password: "പാസ്‌വേഡ്",
        register: "രജിസ്റ്റർ ചെയ്യുക",
        already: "ഇതിനകം അക്കൗണ്ട് ഉണ്ടോ?",
        login: "ലോഗിൻ",
        success: "രജിസ്ട്രേഷൻ വിജയകരമായി!",
        failed: "രജിസ്ട്രേഷൻ പരാജയപ്പെട്ടു"
    },
    Urdu: {
        createAccount: "اکاؤنٹ بنائیں",
        fullName: "پورا نام",
        email: "ای میل",
        password: "پاس ورڈ",
        register: "رجسٹر کریں",
        already: "کیا آپ کا پہلے سے اکاؤنٹ ہے؟",
        login: "لاگ ان",
        success: "رجسٹریشن کامیاب ہوگئی!",
        failed: "رجسٹریشن ناکام ہوگئی"
    }
};

function Register() {
    const { language } = useLanguage();
    const words = translations[language] || translations.English;
    const isUrdu = language === "Urdu";

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setMessage("");

            await registerUser(formData);

            alert(words.success);

            navigate("/");
        } catch (error) {
            setMessage(error.message || words.failed);
        }
    };

    return (
        <div className="auth-page" dir={isUrdu ? "rtl" : "ltr"}>
            <div className="auth-card">

                <h1>CivicConnect</h1>

                <h2>{words.createAccount}</h2>

                {message && (
                    <p className="error-message">
                        {message}
                    </p>
                )}

                <form onSubmit={handleSubmit}>

                    <input
                        type="text"
                        name="name"
                        placeholder={words.fullName}
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="email"
                        name="email"
                        placeholder={words.email}
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <div className="password-container">

                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            placeholder={words.password}
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() =>
                                setShowPassword(!showPassword)
                            }
                        >
                            {showPassword ? "🙈" : "👁️"}
                        </button>

                    </div>

                    <button type="submit">
                        {words.register}
                    </button>

                </form>

                <p>
                    {words.already}{" "}
                    <Link to="/">
                        {words.login}
                    </Link>
                </p>

            </div>
        </div>
    );
}

export default Register;
