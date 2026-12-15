
import { useRef, useState } from "react";
import { useLanguage } from "../components/LanguageContext";


const translations = {
    English: {
        title: "Voice Complaint",
        instruction: "Speak in your selected language:",
        start: "Start Speaking",
        stop: "Stop Recording",
        listening: "Listening... Speak now.",
        processing: "Processing your voice. Please wait...",
        recognized: "Recognized Speech",
        microphoneError: "Unable to access your microphone.",
        browserError: "Your browser does not support microphone recording.",
        noAudio: "No audio was recorded. Please try again.",
        noSpeech: "No speech recognized. Please try again.",
        transcriptionError: "Transcription failed.",
        voiceError: "Unable to process your voice."
    },
    Telugu: {
        title: "వాయిస్ ఫిర్యాదు",
        instruction: "మీరు ఎంచుకున్న భాషలో మాట్లాడండి:",
        start: "మాట్లాడటం ప్రారంభించండి",
        stop: "రికార్డింగ్ ఆపండి",
        listening: "వింటున్నాము... ఇప్పుడు మాట్లాడండి.",
        processing: "మీ వాయిస్‌ను ప్రాసెస్ చేస్తున్నాము. దయచేసి వేచి ఉండండి...",
        recognized: "గుర్తించిన మాటలు",
        microphoneError: "మైక్రోఫోన్‌ను యాక్సెస్ చేయలేకపోయాము.",
        browserError: "మీ బ్రౌజర్ మైక్రోఫోన్ రికార్డింగ్‌కు మద్దతు ఇవ్వదు.",
        noAudio: "ఆడియో రికార్డ్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.",
        noSpeech: "మాటలు గుర్తించబడలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.",
        transcriptionError: "మాటలను టెక్స్ట్‌గా మార్చలేకపోయాము.",
        voiceError: "మీ వాయిస్‌ను ప్రాసెస్ చేయలేకపోయాము."
    },
    Hindi: {
        title: "आवाज़ से शिकायत",
        instruction: "अपनी चुनी हुई भाषा में बोलें:",
        start: "बोलना शुरू करें",
        stop: "रिकॉर्डिंग रोकें",
        listening: "सुन रहे हैं... अब बोलें।",
        processing: "आपकी आवाज़ प्रोसेस हो रही है। कृपया प्रतीक्षा करें...",
        recognized: "पहचाने गए शब्द",
        microphoneError: "माइक्रोफ़ोन तक पहुँच नहीं हो सकी।",
        browserError: "आपका ब्राउज़र माइक्रोफ़ोन रिकॉर्डिंग का समर्थन नहीं करता।",
        noAudio: "कोई ऑडियो रिकॉर्ड नहीं हुआ। कृपया फिर से प्रयास करें।",
        noSpeech: "कोई आवाज़ पहचानी नहीं गई। कृपया फिर से प्रयास करें।",
        transcriptionError: "आवाज़ को टेक्स्ट में नहीं बदला जा सका।",
        voiceError: "आपकी आवाज़ प्रोसेस नहीं हो सकी।"
    },
    Tamil: {
        title: "குரல் புகார்",
        instruction: "நீங்கள் தேர்ந்தெடுத்த மொழியில் பேசுங்கள்:",
        start: "பேசத் தொடங்குங்கள்",
        stop: "பதிவை நிறுத்துங்கள்",
        listening: "கேட்டுக்கொண்டிருக்கிறோம்... இப்போது பேசுங்கள்.",
        processing: "உங்கள் குரல் செயலாக்கப்படுகிறது. காத்திருக்கவும்...",
        recognized: "அடையாளம் காணப்பட்ட பேச்சு",
        microphoneError: "மைக்ரோஃபோனை அணுக முடியவில்லை.",
        browserError: "உங்கள் உலாவி மைக்ரோஃபோன் பதிவை ஆதரிக்கவில்லை.",
        noAudio: "ஆடியோ பதிவு செய்யப்படவில்லை. மீண்டும் முயற்சிக்கவும்.",
        noSpeech: "பேச்சு அடையாளம் காணப்படவில்லை. மீண்டும் முயற்சிக்கவும்.",
        transcriptionError: "குரலை உரையாக மாற்ற முடியவில்லை.",
        voiceError: "உங்கள் குரலை செயலாக்க முடியவில்லை."
    },
    Kannada: {
        title: "ಧ್ವನಿ ದೂರು",
        instruction: "ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ:",
        start: "ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ",
        stop: "ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ",
        listening: "ಕೇಳುತ್ತಿದ್ದೇವೆ... ಈಗ ಮಾತನಾಡಿ.",
        processing: "ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲಾಗುತ್ತಿದೆ. ದಯವಿಟ್ಟು ಕಾಯಿರಿ...",
        recognized: "ಗುರುತಿಸಿದ ಮಾತು",
        microphoneError: "ಮೈಕ್ರೋಫೋನ್ ಪ್ರವೇಶಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
        browserError: "ನಿಮ್ಮ ಬ್ರೌಸರ್ ಮೈಕ್ರೋಫೋನ್ ರೆಕಾರ್ಡಿಂಗ್ ಅನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.",
        noAudio: "ಆಡಿಯೋ ರೆಕಾರ್ಡ್ ಆಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        noSpeech: "ಮಾತು ಗುರುತಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        transcriptionError: "ಧ್ವನಿಯನ್ನು ಪಠ್ಯಕ್ಕೆ ಪರಿವರ್ತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
        voiceError: "ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
    },
    Malayalam: {
        title: "ശബ്ദ പരാതി",
        instruction: "നിങ്ങൾ തിരഞ്ഞെടുത്ത ഭാഷയിൽ സംസാരിക്കുക:",
        start: "സംസാരിക്കാൻ തുടങ്ങുക",
        stop: "റെക്കോർഡിംഗ് നിർത്തുക",
        listening: "കേൾക്കുന്നു... ഇപ്പോൾ സംസാരിക്കുക.",
        processing: "നിങ്ങളുടെ ശബ്ദം പ്രോസസ്സ് ചെയ്യുന്നു. ദയവായി കാത്തിരിക്കുക...",
        recognized: "തിരിച്ചറിഞ്ഞ സംസാരം",
        microphoneError: "മൈക്രോഫോൺ ആക്സസ് ചെയ്യാൻ കഴിഞ്ഞില്ല.",
        browserError: "നിങ്ങളുടെ ബ്രൗസർ മൈക്രോഫോൺ റെക്കോർഡിംഗിനെ പിന്തുണയ്ക്കുന്നില്ല.",
        noAudio: "ഓഡിയോ റെക്കോർഡ് ചെയ്തിട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.",
        noSpeech: "സംസാരം തിരിച്ചറിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.",
        transcriptionError: "സംസാരം ടെക്സ്റ്റാക്കി മാറ്റാൻ കഴിഞ്ഞില്ല.",
        voiceError: "നിങ്ങളുടെ ശബ്ദം പ്രോസസ്സ് ചെയ്യാൻ കഴിഞ്ഞില്ല."
    },
    Urdu: {
        title: "آواز کے ذریعے شکایت",
        instruction: "اپنی منتخب کردہ زبان میں بات کریں:",
        start: "بولنا شروع کریں",
        stop: "ریکارڈنگ بند کریں",
        listening: "سن رہے ہیں... اب بولیں۔",
        processing: "آپ کی آواز پر کارروائی ہو رہی ہے۔ براہ کرم انتظار کریں...",
        recognized: "پہچانی گئی آواز",
        microphoneError: "مائیکروفون تک رسائی حاصل نہیں ہو سکی۔",
        browserError: "آپ کا براؤزر مائیکروفون ریکارڈنگ کی حمایت نہیں کرتا۔",
        noAudio: "کوئی آڈیو ریکارڈ نہیں ہوئی۔ دوبارہ کوشش کریں۔",
        noSpeech: "کوئی آواز شناخت نہیں ہوئی۔ دوبارہ کوشش کریں۔",
        transcriptionError: "آواز کو متن میں تبدیل نہیں کیا جا سکا۔",
        voiceError: "آپ کی آواز پر کارروائی نہیں ہو سکی۔"
    }
};

function DashboardVoiceReport() {
    const { language } = useLanguage();
    const t = translations[language] || translations.English;

    const [recording, setRecording] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [transcript, setTranscript] = useState("");
    const [error, setError] = useState("");

    const recorderRef = useRef(null);
    const streamRef = useRef(null);
    const chunksRef = useRef([]);

    const startRecording = async () => {
        try {
            setError("");
            setTranscript("");

            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error(t.browserError);
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true
            });

            streamRef.current = stream;
            chunksRef.current = [];

            const mimeType = MediaRecorder.isTypeSupported("audio/webm")
                ? "audio/webm"
                : "";

            const recorder = new MediaRecorder(
                stream,
                mimeType ? { mimeType } : undefined
            );

            recorderRef.current = recorder;

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };

            recorder.onstop = async () => {
                stream.getTracks().forEach(track => track.stop());
                streamRef.current = null;

                const audioBlob = new Blob(chunksRef.current, {
                    type: recorder.mimeType || "audio/webm"
                });

                if (!audioBlob.size) {
                    setError(t.noAudio);
                    setProcessing(false);
                    return;
                }

                await uploadAudio(audioBlob);
            };

            recorder.start();
            setRecording(true);

        } catch (err) {
            setError(err.message || t.microphoneError);
            setRecording(false);
            setProcessing(false);
        }
    };

    const stopRecording = () => {
        if (recorderRef.current?.state === "recording") {
            recorderRef.current.stop();
            setRecording(false);
            setProcessing(true);
        }
    };

    const uploadAudio = async (audioBlob) => {
        try {
            const formData = new FormData();

            formData.append("audio", audioBlob, "voice-report.webm");
            formData.append("language", language);

            const response = await fetch(
                "http://localhost:5000/api/voice/transcribe",
                {
                    method: "POST",
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || t.transcriptionError);
            }

            setTranscript(data.transcript || "");

            if (!data.transcript) {
                setError(t.noSpeech);
            }

        } catch (err) {
            setError(err.message || t.voiceError);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div
            dir={language === "Urdu" ? "rtl" : "ltr"}
            style={{
                padding: "24px",
                background: "#ffffff",
                borderRadius: "14px",
                boxShadow: "0 4px 18px rgba(0,0,0,0.06)",
                margin: "20px 0"
            }}
        >
            <h2>{t.title}</h2>

            <p>
                {t.instruction} <strong>{language}</strong>
            </p>

            <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                disabled={processing}
                style={{
                    padding: "12px 22px",
                    border: "none",
                    borderRadius: "8px",
                    background: recording ? "#dc2626" : "#166534",
                    color: "white",
                    cursor: processing ? "not-allowed" : "pointer",
                    fontSize: "15px"
                }}
            >
                {recording ? t.stop : t.start}
            </button>

            {recording && <p>{t.listening}</p>}

            {processing && <p>{t.processing}</p>}

            {error && (
                <p style={{ color: "#dc2626" }}>{error}</p>
            )}

            {transcript && (
                <div style={{
                    marginTop: "20px",
                    padding: "15px",
                    background: "#f0fdf4",
                    borderRadius: "8px"
                }}>
                    <strong>{t.recognized}</strong>
                    <p>{transcript}</p>
                </div>
            )}
        </div>
    );
}

export default DashboardVoiceReport;
