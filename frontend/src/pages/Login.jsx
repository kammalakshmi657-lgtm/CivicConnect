
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/api";
import { useLanguage } from "../components/LanguageContext";
import "./Login.css";

import repairImage from "../assets/road-repair.jpg";

const translations = {
    English: {
        tag: "TOGETHER FOR BETTER COMMUNITIES",
        heading1: "Every voice",
        heading2: "can make a",
        heading3: "difference.",
        description: "Be part of a community that reports problems, follows progress, and helps build better neighbourhoods.",
        footer: "Building better neighbourhoods.",
        newUser: "New to CivicConnect?",
        createAccount: "Create account",
        welcome: "WELCOME BACK",
        signIn: "Sign in to",
        access: "Access your account to report issues and stay updated on your complaints.",
        email: "Email address",
        emailPlaceholder: "Enter your email address",
        password: "Password",
        passwordPlaceholder: "Enter your password",
        hide: "Hide",
        show: "Show",
        signingIn: "Signing in...",
        signInButton: "Sign In",
        or: "OR",
        noAccount: "Don't have an account?",
        register: "Register here",
        security: "Your account information is protected.",
        bottom: "Making local change possible, one report at a time.",
        loginError: "Login failed. Please try again."
    },

    Telugu: {
        tag: "మెరుగైన సమాజాల కోసం కలిసి పనిచేద్దాం",
        heading1: "ప్రతి గొంతు",
        heading2: "మార్పును",
        heading3: "తీసుకురాగలదు.",
        description: "సమస్యలను నివేదించే, పురోగతిని తెలుసుకునే మరియు మెరుగైన పరిసరాలను నిర్మించడంలో సహాయపడే సమాజంలో భాగం అవ్వండి.",
        footer: "మెరుగైన పరిసరాల నిర్మాణం.",
        newUser: "సివిక్ కనెక్ట్‌కు కొత్తగా వచ్చారా?",
        createAccount: "ఖాతా సృష్టించండి",
        welcome: "తిరిగి స్వాగతం",
        signIn: "సైన్ ఇన్ చేయండి",
        access: "సమస్యలను నివేదించడానికి మరియు మీ ఫిర్యాదుల నవీకరణలను తెలుసుకోవడానికి మీ ఖాతాలోకి ప్రవేశించండి.",
        email: "ఇమెయిల్ చిరునామా",
        emailPlaceholder: "మీ ఇమెయిల్ చిరునామాను నమోదు చేయండి",
        password: "పాస్‌వర్డ్",
        passwordPlaceholder: "మీ పాస్‌వర్డ్‌ను నమోదు చేయండి",
        hide: "దాచు",
        show: "చూపించు",
        signingIn: "ప్రవేశిస్తోంది...",
        signInButton: "సైన్ ఇన్",
        or: "లేదా",
        noAccount: "మీకు ఖాతా లేదా?",
        register: "ఇక్కడ నమోదు చేసుకోండి",
        security: "మీ ఖాతా సమాచారం సురక్షితంగా ఉంటుంది.",
        bottom: "ప్రతి నివేదికతో స్థానిక మార్పును సాధిద్దాం.",
        loginError: "లాగిన్ విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి."
    },

    Hindi: {
        tag: "बेहतर समुदायों के लिए मिलकर काम करें",
        heading1: "हर आवाज़",
        heading2: "बदलाव ला",
        heading3: "सकती है।",
        description: "ऐसे समुदाय का हिस्सा बनें जो समस्याओं की रिपोर्ट करता है, प्रगति पर नज़र रखता है और बेहतर पड़ोस बनाने में मदद करता है।",
        footer: "बेहतर पड़ोस का निर्माण।",
        newUser: "सिविककनेक्ट पर नए हैं?",
        createAccount: "खाता बनाएँ",
        welcome: "वापसी पर स्वागत है",
        signIn: "साइन इन करें",
        access: "समस्याओं की रिपोर्ट करने और अपनी शिकायतों के अपडेट देखने के लिए अपने खाते में प्रवेश करें।",
        email: "ईमेल पता",
        emailPlaceholder: "अपना ईमेल पता दर्ज करें",
        password: "पासवर्ड",
        passwordPlaceholder: "अपना पासवर्ड दर्ज करें",
        hide: "छिपाएँ",
        show: "दिखाएँ",
        signingIn: "साइन इन हो रहा है...",
        signInButton: "साइन इन",
        or: "या",
        noAccount: "क्या आपका खाता नहीं है?",
        register: "यहाँ पंजीकरण करें",
        security: "आपके खाते की जानकारी सुरक्षित है।",
        bottom: "हर रिपोर्ट के साथ स्थानीय बदलाव संभव बनाना।",
        loginError: "लॉगिन विफल हुआ। कृपया फिर से प्रयास करें।"
    },

    Tamil: {
        tag: "சிறந்த சமூகங்களுக்காக ஒன்றிணைவோம்",
        heading1: "ஒவ்வொரு குரலும்",
        heading2: "மாற்றத்தை",
        heading3: "உருவாக்கும்.",
        description: "பிரச்சினைகளைப் புகாரளித்து, முன்னேற்றத்தைக் கண்காணித்து, சிறந்த சுற்றுப்புறங்களை உருவாக்க உதவும் சமூகத்தில் இணையுங்கள்.",
        footer: "சிறந்த சுற்றுப்புறங்களை உருவாக்குதல்.",
        newUser: "சிவிக் கனெக்டிற்கு புதியவரா?",
        createAccount: "கணக்கை உருவாக்கவும்",
        welcome: "மீண்டும் வரவேற்கிறோம்",
        signIn: "உள்நுழையவும்",
        access: "பிரச்சினைகளைப் புகாரளிக்கவும் உங்கள் புகார்களின் புதுப்பிப்புகளைப் பெறவும் உங்கள் கணக்கில் நுழையுங்கள்.",
        email: "மின்னஞ்சல் முகவரி",
        emailPlaceholder: "உங்கள் மின்னஞ்சல் முகவரியை உள்ளிடவும்",
        password: "கடவுச்சொல்",
        passwordPlaceholder: "உங்கள் கடவுச்சொல்லை உள்ளிடவும்",
        hide: "மறைக்கவும்",
        show: "காண்பிக்கவும்",
        signingIn: "உள்நுழைகிறது...",
        signInButton: "உள்நுழையவும்",
        or: "அல்லது",
        noAccount: "உங்களிடம் கணக்கு இல்லையா?",
        register: "இங்கே பதிவு செய்யவும்",
        security: "உங்கள் கணக்குத் தகவல் பாதுகாக்கப்படுகிறது.",
        bottom: "ஒவ்வொரு புகாரின் மூலமும் உள்ளூர் மாற்றத்தை உருவாக்குதல்.",
        loginError: "உள்நுழைவு தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும்."
    },

    Kannada: {
        tag: "ಉತ್ತಮ ಸಮುದಾಯಗಳಿಗಾಗಿ ಒಟ್ಟಾಗಿ ಕೆಲಸ ಮಾಡೋಣ",
        heading1: "ಪ್ರತಿಯೊಂದು ಧ್ವನಿಯೂ",
        heading2: "ಬದಲಾವಣೆಯನ್ನು",
        heading3: "ತರಬಹುದು.",
        description: "ಸಮಸ್ಯೆಗಳನ್ನು ವರದಿ ಮಾಡುವ, ಪ್ರಗತಿಯನ್ನು ಗಮನಿಸುವ ಮತ್ತು ಉತ್ತಮ ನೆರೆಹೊರೆಗಳನ್ನು ನಿರ್ಮಿಸಲು ಸಹಾಯ ಮಾಡುವ ಸಮುದಾಯದ ಭಾಗವಾಗಿರಿ.",
        footer: "ಉತ್ತಮ ನೆರೆಹೊರೆಗಳ ನಿರ್ಮಾಣ.",
        newUser: "ಸಿವಿಕ್ ಕನೆಕ್ಟ್‌ಗೆ ಹೊಸಬರೇ?",
        createAccount: "ಖಾತೆ ರಚಿಸಿ",
        welcome: "ಮತ್ತೆ ಸ್ವಾಗತ",
        signIn: "ಸೈನ್ ಇನ್ ಮಾಡಿ",
        access: "ಸಮಸ್ಯೆಗಳನ್ನು ವರದಿ ಮಾಡಲು ಮತ್ತು ನಿಮ್ಮ ದೂರುಗಳ ನವೀಕರಣಗಳನ್ನು ತಿಳಿಯಲು ನಿಮ್ಮ ಖಾತೆಗೆ ಪ್ರವೇಶಿಸಿ.",
        email: "ಇಮೇಲ್ ವಿಳಾಸ",
        emailPlaceholder: "ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ",
        password: "ಪಾಸ್‌ವರ್ಡ್",
        passwordPlaceholder: "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ",
        hide: "ಮರೆಮಾಡಿ",
        show: "ತೋರಿಸಿ",
        signingIn: "ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ...",
        signInButton: "ಸೈನ್ ಇನ್",
        or: "ಅಥವಾ",
        noAccount: "ನಿಮಗೆ ಖಾತೆ ಇಲ್ಲವೇ?",
        register: "ಇಲ್ಲಿ ನೋಂದಾಯಿಸಿ",
        security: "ನಿಮ್ಮ ಖಾತೆಯ ಮಾಹಿತಿ ಸುರಕ್ಷಿತವಾಗಿದೆ.",
        bottom: "ಪ್ರತಿ ವರದಿಯ ಮೂಲಕ ಸ್ಥಳೀಯ ಬದಲಾವಣೆಯನ್ನು ಸಾಧ್ಯವಾಗಿಸುವುದು.",
        loginError: "ಲಾಗಿನ್ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
    },

    Malayalam: {
        tag: "മെച്ചപ്പെട്ട സമൂഹങ്ങൾക്കായി ഒന്നിച്ച് പ്രവർത്തിക്കാം",
        heading1: "ഓരോ ശബ്ദത്തിനും",
        heading2: "മാറ്റം",
        heading3: "സൃഷ്ടിക്കാം.",
        description: "പ്രശ്നങ്ങൾ റിപ്പോർട്ട് ചെയ്യുകയും പുരോഗതി നിരീക്ഷിക്കുകയും മികച്ച അയൽപക്കങ്ങൾ നിർമ്മിക്കാൻ സഹായിക്കുകയും ചെയ്യുന്ന സമൂഹത്തിന്റെ ഭാഗമാകൂ.",
        footer: "മെച്ചപ്പെട്ട അയൽപക്കങ്ങൾ നിർമ്മിക്കുക.",
        newUser: "സിവിക് കണക്ടിൽ പുതിയ ആളാണോ?",
        createAccount: "അക്കൗണ്ട് സൃഷ്ടിക്കുക",
        welcome: "വീണ്ടും സ്വാഗതം",
        signIn: "സൈൻ ഇൻ ചെയ്യുക",
        access: "പ്രശ്നങ്ങൾ റിപ്പോർട്ട് ചെയ്യാനും നിങ്ങളുടെ പരാതികളുടെ അപ്‌ഡേറ്റുകൾ അറിയാനും അക്കൗണ്ടിൽ പ്രവേശിക്കുക.",
        email: "ഇമെയിൽ വിലാസം",
        emailPlaceholder: "നിങ്ങളുടെ ഇമെയിൽ വിലാസം നൽകുക",
        password: "പാസ്‌വേഡ്",
        passwordPlaceholder: "നിങ്ങളുടെ പാസ്‌വേഡ് നൽകുക",
        hide: "മറയ്ക്കുക",
        show: "കാണിക്കുക",
        signingIn: "സൈൻ ഇൻ ചെയ്യുന്നു...",
        signInButton: "സൈൻ ഇൻ",
        or: "അല്ലെങ്കിൽ",
        noAccount: "അക്കൗണ്ട് ഇല്ലേ?",
        register: "ഇവിടെ രജിസ്റ്റർ ചെയ്യുക",
        security: "നിങ്ങളുടെ അക്കൗണ്ട് വിവരങ്ങൾ സുരക്ഷിതമാണ്.",
        bottom: "ഓരോ റിപ്പോർട്ടിലൂടെയും പ്രാദേശിക മാറ്റം സാധ്യമാക്കുന്നു.",
        loginError: "ലോഗിൻ പരാജയപ്പെട്ടു. വീണ്ടും ശ്രമിക്കുക."
    },

    Urdu: {
        tag: "بہتر معاشروں کے لیے مل کر کام کریں",
        heading1: "ہر آواز",
        heading2: "تبدیلی لا",
        heading3: "سکتی ہے۔",
        description: "ایسی کمیونٹی کا حصہ بنیں جو مسائل کی اطلاع دیتی ہے، پیش رفت دیکھتی ہے اور بہتر محلوں کی تعمیر میں مدد کرتی ہے۔",
        footer: "بہتر محلوں کی تعمیر۔",
        newUser: "سِوک کنیکٹ پر نئے ہیں؟",
        createAccount: "اکاؤنٹ بنائیں",
        welcome: "واپسی پر خوش آمدید",
        signIn: "سائن اِن کریں",
        access: "مسائل کی اطلاع دینے اور اپنی شکایات کی تازہ ترین معلومات حاصل کرنے کے لیے اپنے اکاؤنٹ میں داخل ہوں۔",
        email: "ای میل پتہ",
        emailPlaceholder: "اپنا ای میل پتہ درج کریں",
        password: "پاس ورڈ",
        passwordPlaceholder: "اپنا پاس ورڈ درج کریں",
        hide: "چھپائیں",
        show: "دکھائیں",
        signingIn: "سائن اِن ہو رہا ہے...",
        signInButton: "سائن اِن",
        or: "یا",
        noAccount: "کیا آپ کا اکاؤنٹ نہیں ہے؟",
        register: "یہاں رجسٹر کریں",
        security: "آپ کے اکاؤنٹ کی معلومات محفوظ ہیں۔",
        bottom: "ہر رپورٹ کے ذریعے مقامی تبدیلی ممکن بنانا۔",
        loginError: "لاگ اِن ناکام ہوا۔ دوبارہ کوشش کریں۔"
    }
};

function Login() {
    const { language } = useLanguage();
    const words = translations[language] || translations.English;
    const isUrdu = language === "Urdu";

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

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
            setLoading(true);

            const data = await loginUser(formData);

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            if (data.user.role === "admin") {
                navigate("/admin");
            } else {
                navigate("/dashboard");
            }
        } catch (error) {
            setMessage(error.message || words.loginError);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page" dir={isUrdu ? "rtl" : "ltr"}>

            <section className="login-visual">
                <Link to="/" className="login-brand">
                    <span className="login-brand-icon">C</span>
                    <span>CivicConnect</span>
                </Link>

                <div className="login-visual-image">
                    <img
                        src={repairImage}
                        alt="Road improvement and community infrastructure"
                    />

                    <div className="login-image-overlay"></div>

                    <div className="login-visual-content">
                        <span className="login-tag">{words.tag}</span>

                        <h1>
                            {words.heading1}
                            <br />
                            {words.heading2}
                            <br />
                            <span>{words.heading3}</span>
                        </h1>

                        <p>{words.description}</p>
                    </div>
                </div>

                <div className="login-visual-footer">
                    <span>© {new Date().getFullYear()} CivicConnect</span>
                    <span>{words.footer}</span>
                </div>
            </section>

            <section className="login-form-section">

                <div className="login-top-link">
                    <span>{words.newUser}</span>
                    <Link to="/register">{words.createAccount} ↗</Link>
                </div>

                <div className="login-form-wrapper">

                    <div className="login-welcome">
                        <div className="login-welcome-icon">
                            <span>↗</span>
                        </div>

                        <span className="login-small-heading">
                            {words.welcome}
                        </span>

                        <h2>
                            {words.signIn}
                            <br />
                            <span>CivicConnect.</span>
                        </h2>

                        <p>{words.access}</p>
                    </div>

                    {message && (
                        <div className="login-error">
                            <span>!</span>
                            {message}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="login-form">

                        <div className="login-input-group">
                            <label htmlFor="login-email">
                                {words.email}
                            </label>

                            <div className="login-input-wrapper">
                                <span className="login-input-icon">✉</span>

                                <input
                                    id="login-email"
                                    type="email"
                                    name="email"
                                    placeholder={words.emailPlaceholder}
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />
                            </div>
                        </div>

                        <div className="login-input-group">
                            <label htmlFor="login-password">
                                {words.password}
                            </label>

                            <div className="login-input-wrapper">
                                <span className="login-input-icon">⌑</span>

                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder={words.passwordPlaceholder}
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="login-password-toggle"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label={
                                        showPassword ? words.hide : words.show
                                    }
                                >
                                    {showPassword ? words.hide : words.show}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="login-submit-button"
                            disabled={loading}
                        >
                            {loading ? words.signingIn : words.signInButton}
                            {!loading && <span>↗</span>}
                        </button>

                    </form>

                    <div className="login-divider">
                        <span>{words.or}</span>
                    </div>

                    <p className="login-register-text">
                        {words.noAccount}
                        <Link to="/register"> {words.register}</Link>
                    </p>

                    <div className="login-security-note">
                        <span>✓</span>
                        {words.security}
                    </div>

                </div>

                <div className="login-bottom-note">
                    {words.bottom}
                </div>

            </section>
        </div>
    );
}

export default Login;
