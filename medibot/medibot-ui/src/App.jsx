import { useState, useEffect, useRef } from "react";
import { auth, googleProvider, db } from "./firebase";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'DM Sans', sans-serif; background: #1a0f1e; color: #F8F4E9; min-height: 100vh; }
  .page { min-height: 100vh; display: flex; }
  .auth-left {
    width: 45%; background: linear-gradient(160deg, #502D55 0%, #2D1B33 60%, #1a0f1e 100%);
    display: flex; flex-direction: column; justify-content: center; align-items: center;
    padding: 60px 40px; position: relative; overflow: hidden;
  }
  .auth-left::before { content: ''; position: absolute; width: 400px; height: 400px; border-radius: 50%; border: 1px solid rgba(246,219,192,0.08); top: -100px; left: -100px; }
  .auth-left::after { content: ''; position: absolute; width: 300px; height: 300px; border-radius: 50%; border: 1px solid rgba(246,219,192,0.06); bottom: -80px; right: -80px; }
  .brand-logo { font-family: 'Playfair Display', serif; font-size: 48px; font-weight: 700; color: #F6DBC0; line-height: 1; margin-bottom: 8px; position: relative; z-index: 1; }
  .brand-tagline { font-size: 13px; color: #C9A8C0; letter-spacing: 2px; text-transform: uppercase; position: relative; z-index: 1; }
  .brand-desc { margin-top: 48px; font-size: 14px; color: rgba(248,244,233,0.5); line-height: 1.8; text-align: center; max-width: 280px; position: relative; z-index: 1; }
  .auth-dots { display: flex; gap: 8px; margin-top: 40px; position: relative; z-index: 1; }
  .auth-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(246,219,192,0.2); }
  .auth-dot.active { background: #F6DBC0; width: 24px; border-radius: 4px; }
  .auth-right { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 60px 40px; background: #1a0f1e; }
  .auth-form { width: 100%; max-width: 380px; }
  .auth-title { font-family: 'Playfair Display', serif; font-size: 32px; font-weight: 400; color: #F8F4E9; margin-bottom: 8px; }
  .auth-subtitle { font-size: 14px; color: #C9A8C0; margin-bottom: 36px; }
  .form-group { margin-bottom: 20px; }
  .form-label { display: block; font-size: 12px; color: #C9A8C0; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 8px; }
  .form-input { width: 100%; padding: 14px 16px; background: rgba(80,45,85,0.2); border: 1px solid rgba(147,80,115,0.3); border-radius: 10px; color: #F8F4E9; font-size: 14px; font-family: 'DM Sans', sans-serif; outline: none; transition: all 0.2s; }
  .form-input:focus { border-color: #F6DBC0; background: rgba(80,45,85,0.35); }
  .form-input::placeholder { color: rgba(248,244,233,0.2); }
  .btn-primary { width: 100%; padding: 15px; background: linear-gradient(135deg, #935073, #502D55); border: none; border-radius: 10px; color: #F8F4E9; font-size: 15px; font-family: 'DM Sans', sans-serif; font-weight: 500; cursor: pointer; margin-top: 8px; transition: opacity 0.2s; }
  .btn-primary:hover { opacity: 0.9; }
  .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-google { width: 100%; padding: 13px; background: transparent; border: 1px solid rgba(147,80,115,0.4); border-radius: 10px; color: #C9A8C0; font-size: 14px; font-family: 'DM Sans', sans-serif; cursor: pointer; margin-top: 12px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-google:hover { border-color: #F6DBC0; color: #F6DBC0; }
  .auth-divider { display: flex; align-items: center; gap: 12px; margin: 20px 0; color: rgba(248,244,233,0.2); font-size: 12px; }
  .auth-divider::before, .auth-divider::after { content: ''; flex: 1; height: 1px; background: rgba(147,80,115,0.2); }
  .auth-switch { text-align: center; margin-top: 24px; font-size: 13px; color: #C9A8C0; }
  .auth-link { color: #F6DBC0; cursor: pointer; }
  .forgot { text-align: right; font-size: 12px; color: #C9A8C0; cursor: pointer; margin-top: -12px; margin-bottom: 20px; }
  .forgot:hover { color: #F6DBC0; }
  .error-msg { background: rgba(220,80,80,0.15); border: 1px solid rgba(220,80,80,0.3); border-radius: 8px; padding: 10px 14px; font-size: 13px; color: #f08080; margin-bottom: 16px; text-align: center; }
  .chat-page { display: flex; height: 100vh; background: #1a0f1e; }
  .sidebar { width: 260px; background: rgba(45,27,51,0.8); border-right: 1px solid rgba(147,80,115,0.2); display: flex; flex-direction: column; }
  .sidebar-header { padding: 24px 20px; border-bottom: 1px solid rgba(147,80,115,0.15); }
  .sidebar-brand { font-family: 'Playfair Display', serif; font-size: 22px; color: #F6DBC0; }
  .sidebar-section { padding: 16px 20px 8px; font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: rgba(201,168,192,0.4); }
  .device-list { flex: 1; overflow-y: auto; padding: 0 12px; }
  .sidebar-footer { padding: 16px 20px; border-top: 1px solid rgba(147,80,115,0.15); }
  .user-pill { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: rgba(80,45,85,0.3); border-radius: 10px; cursor: pointer; transition: background 0.15s; }
  .user-pill:hover { background: rgba(80,45,85,0.5); }
  .user-avatar { width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg, #935073, #502D55); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 500; color: #F6DBC0; flex-shrink: 0; overflow: hidden; }
  .user-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
  .user-name { font-size: 13px; color: #F8F4E9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px; }
  .user-role { font-size: 11px; color: #C9A8C0; }
  .chat-main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  .chat-header { padding: 18px 28px; border-bottom: 1px solid rgba(147,80,115,0.15); display: flex; align-items: center; justify-content: space-between; background: rgba(26,15,30,0.8); flex-shrink: 0; }
  .chat-header-title { font-size: 15px; font-weight: 500; color: #F8F4E9; text-transform: capitalize; }
  .chat-header-sub { font-size: 12px; color: #C9A8C0; margin-top: 2px; }
  .status-badge { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #7dcea0; background: rgba(125,206,160,0.1); padding: 5px 12px; border-radius: 20px; border: 1px solid rgba(125,206,160,0.2); }
  .status-dot { width: 6px; height: 6px; border-radius: 50%; background: #7dcea0; animation: pulse 2s infinite; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
  .messages { flex: 1; overflow-y: auto; padding: 28px; display: flex; flex-direction: column; gap: 16px; scrollbar-width: thin; scrollbar-color: rgba(147,80,115,0.3) transparent; }
  .msg-row { display: flex; gap: 12px; animation: fadeUp 0.3s ease; }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .msg-row.user { flex-direction: row-reverse; }
  .msg-avatar { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 500; flex-shrink: 0; overflow: hidden; }
  .msg-avatar.bot { background: linear-gradient(135deg, #935073, #502D55); color: #F6DBC0; }
  .msg-avatar.user { background: rgba(80,45,85,0.5); color: #C9A8C0; }
  .msg-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: 10px; }
  .bubble { max-width: 70%; padding: 12px 16px; border-radius: 14px; font-size: 14px; line-height: 1.65; white-space: pre-wrap; }
  .bubble.bot { background: rgba(80,45,85,0.35); border: 1px solid rgba(147,80,115,0.2); color: #F8F4E9; border-top-left-radius: 4px; }
  .bubble.user { background: linear-gradient(135deg, #935073, #6b3a5e); color: #F8F4E9; border-top-right-radius: 4px; }
  .typing-dots { display: flex; gap: 4px; padding: 4px 0; }
  .typing-dots span { width: 6px; height: 6px; border-radius: 50%; background: #C9A8C0; animation: bounce 0.8s infinite; }
  .typing-dots span:nth-child(2) { animation-delay: 0.15s; }
  .typing-dots span:nth-child(3) { animation-delay: 0.3s; }
  @keyframes bounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-6px); } }
  .suggestions { display: flex; gap: 8px; flex-wrap: wrap; padding: 0 28px 16px; flex-shrink: 0; }
  .suggestion-chip { padding: 6px 14px; background: rgba(80,45,85,0.25); border: 1px solid rgba(147,80,115,0.25); border-radius: 20px; font-size: 12px; color: #C9A8C0; cursor: pointer; transition: all 0.15s; }
  .suggestion-chip:hover { background: rgba(147,80,115,0.25); color: #F6DBC0; border-color: rgba(246,219,192,0.3); }
  .input-area { padding: 16px 28px 20px; border-top: 1px solid rgba(147,80,115,0.15); background: rgba(26,15,30,0.5); flex-shrink: 0; }
  .input-row { display: flex; gap: 10px; align-items: flex-end; }
  .input-wrap { flex: 1; background: rgba(45,27,51,0.6); border: 1px solid rgba(147,80,115,0.25); border-radius: 12px; padding: 12px 16px; display: flex; align-items: center; gap: 10px; transition: border-color 0.2s; }
  .input-wrap:focus-within { border-color: rgba(246,219,192,0.4); }
  .chat-input { flex: 1; background: transparent; border: none; outline: none; color: #F8F4E9; font-family: 'DM Sans', sans-serif; font-size: 14px; resize: none; line-height: 1.5; max-height: 120px; }
  .chat-input::placeholder { color: rgba(201,168,192,0.35); }
  .upload-btn { padding: 13px 16px; background: rgba(80,45,85,0.4); border: 1px solid rgba(147,80,115,0.3); border-radius: 10px; color: #C9A8C0; cursor: pointer; font-size: 18px; transition: all 0.15s; display: flex; align-items: center; }
  .upload-btn:hover { border-color: #F6DBC0; color: #F6DBC0; }
  .send-btn { padding: 13px 20px; background: linear-gradient(135deg, #935073, #502D55); border: none; border-radius: 10px; color: #F6DBC0; cursor: pointer; font-size: 18px; transition: opacity 0.15s; display: flex; align-items: center; }
  .send-btn:hover { opacity: 0.85; }
  .auth-loading { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #1a0f1e; font-family: 'Playfair Display', serif; font-size: 24px; color: #F6DBC0; }
  .history-loading { text-align: center; padding: 20px; font-size: 13px; color: rgba(201,168,192,0.5); }
`;

const SECTIONS = [
  { name: "Patient Monitoring", devices: ["ecg_monitor", "defibrillator", "infusion_pump", "ventilator", "syringe_pump", "air_bed", "fluid_warmers"] },
  { name: "Cardiology",         devices: ["ecg_monitor", "defibrillator", "stress_test", "abpm", "holter"] },
  { name: "Anaesthesia",        devices: ["laryngoscope", "resuscitator", "video_laryngoscope", "anaesthesia_workstation"] },
  { name: "OT Complex",         devices: ["surgery_lights", "ot_tables"] },
  { name: "Mother & Child Care",devices: ["pulse_oximeter", "radiant_warmer", "phototherapy", "bubble_cpap", "neonatal_ventilator"] },
];

const SCRAPED_DEVICES = [
  "ventilator", "mri_scanner", "defibrillator", "infusion_pump",
  "ecg_monitor", "xray_machine", "ultrasound", "dialysis_machine",
  "pulse_oximeter", "pacemaker"
];

const DEVICE_DESCRIPTIONS = {
  ventilator:       "Mechanical breathing support for ICU patients",
  defibrillator:    "Restoring normal heart rhythm during cardiac arrest",
  ecg_monitor:      "Monitoring electrical activity of the heart",
  infusion_pump:    "Controlled delivery of fluids and medications",
  pulse_oximeter:   "Measuring blood oxygen saturation levels",
  mri_scanner:      "Detailed imaging of soft tissues and organs",
  xray_machine:     "Imaging bones and detecting lung conditions",
  ultrasound:       "Real-time imaging of internal organs",
  dialysis_machine: "Filtering waste from blood in kidney failure",
  pacemaker:        "Regulating abnormal heart rhythms",
};

const SUGGESTIONS = [
  "How does a pacemaker work?",
  "What is MRI used for?",
  "Explain dialysis",
  "Ventilator settings explained",
];

function SectionDropdown({ section, device, setDevice }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginBottom: 4 }}>
      <div onClick={() => setOpen(!open)} style={{ padding: "10px 12px", borderRadius: "8px", fontSize: "12px", color: "#F6DBC0", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(80,45,85,0.3)", marginBottom: 2, fontWeight: 500 }}>
        <span>{section.name}</span>
        <span style={{ fontSize: 10, opacity: 0.7 }}>{open ? "▲" : "▼"}</span>
      </div>
      {open && (
        <div style={{ paddingLeft: 8 }}>
          {section.devices.map(d => {
            const isScraped = SCRAPED_DEVICES.includes(d);
            const isActive = device === d;
            return (
              <div key={d} onClick={() => isScraped && setDevice(d)} style={{ padding: "8px 12px", borderRadius: "6px", fontSize: "12px", color: isActive ? "#F6DBC0" : isScraped ? "#C9A8C0" : "rgba(201,168,192,0.35)", cursor: isScraped ? "pointer" : "not-allowed", background: isActive ? "rgba(147,80,115,0.25)" : "transparent", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2, transition: "all 0.15s" }}>
                <span>• {d.replace(/_/g, " ")}</span>
                {!isScraped && <span style={{ fontSize: 9, background: "rgba(246,219,192,0.1)", border: "1px solid rgba(246,219,192,0.2)", color: "rgba(246,219,192,0.4)", padding: "1px 6px", borderRadius: 4 }}>soon</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function friendlyError(code) {
  switch (code) {
    case "auth/user-not-found":       return "No account found with this email.";
    case "auth/wrong-password":       return "Incorrect password. Please try again.";
    case "auth/invalid-credential":   return "Incorrect email or password.";
    case "auth/email-already-in-use": return "An account with this email already exists.";
    case "auth/weak-password":        return "Password must be at least 6 characters.";
    case "auth/invalid-email":        return "Please enter a valid email address.";
    case "auth/popup-closed-by-user": return "Google sign-in was cancelled.";
    case "auth/too-many-requests":    return "Too many attempts. Please try again later.";
    default:                          return "Something went wrong. Please try again.";
  }
}

async function saveUserToFirestore(firebaseUser, loginMethod, extraData = {}) {
  await setDoc(doc(db, "users", firebaseUser.uid), { uid: firebaseUser.uid, email: firebaseUser.email, name: firebaseUser.displayName || extraData.name || "", photoURL: firebaseUser.photoURL || "", loginMethod, lastLogin: serverTimestamp(), ...extraData }, { merge: true });
}

function LoginPage({ onSwitch }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async () => {
    if (!email || !password) { setError("Please fill in all fields."); return; }
    setLoading(true); setError("");
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await saveUserToFirestore(result.user, "email");
    } catch (err) { setError(friendlyError(err.code)); }
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setLoading(true); setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await saveUserToFirestore(result.user, "google", { createdAt: serverTimestamp() });
    } catch (err) { setError(friendlyError(err.code)); }
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="auth-left">
        <div className="brand-logo">Medi-Aid</div>
        <div className="brand-tagline">Your Medical Assistant</div>
        <div className="brand-desc">Trained on 10 medical devices. Ask questions, upload reports, get intelligent answers.</div>
        <div className="auth-dots"><div className="auth-dot active"></div><div className="auth-dot"></div><div className="auth-dot"></div></div>
      </div>
      <div className="auth-right">
        <div className="auth-form">
          <div className="auth-title">Welcome back</div>
          <div className="auth-subtitle">Sign in to your Medi-Aid account</div>
          {error && <div className="error-msg">{error}</div>}
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleEmailLogin()} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleEmailLogin()} />
          </div>
          <div className="forgot">Forgot password?</div>
          <button className="btn-primary" onClick={handleEmailLogin} disabled={loading}>{loading ? "Signing in…" : "Sign In"}</button>
          <div className="auth-divider">or</div>
          <button className="btn-google" onClick={handleGoogleLogin} disabled={loading}><span style={{ fontWeight: 700, color: "#EA4335" }}>G</span>Continue with Google</button>
          <div className="auth-switch">Don't have an account? <span className="auth-link" onClick={onSwitch}>Sign up</span></div>
        </div>
      </div>
    </div>
  );
}

function SignupPage({ onSwitch }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!name || !email || !password || !confirm) { setError("Please fill in all fields."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true); setError("");
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName: name });
      await setDoc(doc(db, "users", result.user.uid), { uid: result.user.uid, name, email, photoURL: "", loginMethod: "email", createdAt: serverTimestamp(), lastLogin: serverTimestamp() });
    } catch (err) { setError(friendlyError(err.code)); }
    setLoading(false);
  };

  const handleGoogleSignup = async () => {
    setLoading(true); setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await saveUserToFirestore(result.user, "google", { createdAt: serverTimestamp() });
    } catch (err) { setError(friendlyError(err.code)); }
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="auth-left">
        <div className="brand-logo">Medi-Aid</div>
        <div className="brand-tagline">Your Medical Assistant</div>
        <div className="brand-desc">Join thousands of healthcare professionals using AI to understand medical devices better.</div>
        <div className="auth-dots"><div className="auth-dot"></div><div className="auth-dot active"></div><div className="auth-dot"></div></div>
      </div>
      <div className="auth-right">
        <div className="auth-form">
          <div className="auth-title">Create account</div>
          <div className="auth-subtitle">Start your Medi-Aid journey today</div>
          {error && <div className="error-msg">{error}</div>}
          <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" type="text" placeholder="Meghana Sharma" value={name} onChange={e => setName(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Password</label><input className="form-input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Confirm Password</label><input className="form-input" type="password" placeholder="••••••••" value={confirm} onChange={e => setConfirm(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSignup()} /></div>
          <button className="btn-primary" onClick={handleSignup} disabled={loading}>{loading ? "Creating account…" : "Create Account"}</button>
          <div className="auth-divider">or</div>
          <button className="btn-google" onClick={handleGoogleSignup} disabled={loading}><span style={{ fontWeight: 700, color: "#EA4335" }}>G</span>Sign up with Google</button>
          <div className="auth-switch">Already have an account? <span className="auth-link" onClick={onSwitch}>Sign in</span></div>
        </div>
      </div>
    </div>
  );
}

function ChatPage({ user }) {
  const defaultMsg = { role: "bot", text: "Hello! I'm Medi-Aid, your medical device assistant. Ask me anything about ventilators, MRI scanners, pacemakers, and more — or upload a medical report for analysis." };
  const [messages, setMessages] = useState([defaultMsg]);
  const [input, setInput] = useState("");
  const [device, setDevice] = useState("All Devices");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const q = query(collection(db, "chatHistory"), where("userId", "==", user.uid), orderBy("createdAt", "asc"));
        const snapshot = await getDocs(q);
        const history = snapshot.docs.map(d => ({ role: d.data().role, text: d.data().text }));
        if (history.length > 0) setMessages(history);
      } catch (err) { console.error("Failed to load history:", err); }
      setHistoryLoading(false);
    };
    loadHistory();
  }, [user.uid]);

  const saveMessage = async (role, text, activeDevice) => {
    try { await addDoc(collection(db, "chatHistory"), { userId: user.uid, role, text, device: activeDevice, createdAt: serverTimestamp() }); }
    catch (err) { console.error("Failed to save message:", err); }
  };

  const handleLogout = async () => { await signOut(auth); };

  const send = async (text) => {
    const msg = text || input;
    if (!msg.trim() || loading) return;
    setMessages(prev => [...prev, { role: "user", text: msg }]);
    setInput("");
    setLoading(true);
    await saveMessage("user", msg, device);
    try {
      const res = await fetch("http://localhost:5000/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: msg, device, history: messages }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      if (!data.reply) throw new Error("The assistant returned an empty response.");
      setMessages(prev => [...prev, { role: "bot", text: data.reply }]);
      await saveMessage("bot", data.reply, device);
    } catch (err) {
      console.error("Chat request failed:", err);
      const errMsg = err.message === "Failed to fetch"
        ? "Could not reach the Flask API. Make sure it's running on localhost:5000"
        : err.message || "Something went wrong. Please try again.";
      setMessages(prev => [...prev, { role: "bot", text: errMsg }]);
      await saveMessage("bot", errMsg, device);
    }
    setLoading(false);
  };

  const uploadPDF = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const uploadText = `📄 Uploaded: ${file.name}`;
    setMessages(prev => [...prev, { role: "user", text: uploadText }]);
    await saveMessage("user", uploadText, device);
    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("http://localhost:5000/analyze-report", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      if (!data.reply) throw new Error("The assistant returned an empty response.");
      setMessages(prev => [...prev, { role: "bot", text: data.reply }]);
      await saveMessage("bot", data.reply, device);
    } catch (err) {
      console.error("Report analysis failed:", err);
      const errMsg = err.message === "Failed to fetch"
        ? "Could not reach the Flask API. Make sure it's running on localhost:5000"
        : err.message || "Error analyzing report.";
      setMessages(prev => [...prev, { role: "bot", text: errMsg }]);
      await saveMessage("bot", errMsg, device);
    }
    setLoading(false);
    e.target.value = "";
  };

  const userInitial = user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U";
  const userName = user?.displayName || user?.email || "User";
  const recentQuestions = [...new Map(messages.filter(m => m.role === "user").map(m => [m.text, m])).values()].slice(-8).reverse();

  return (
    <div className="chat-page">
      <div className="sidebar">
        <div className="sidebar-header"><div className="sidebar-brand">Medi-Aid</div></div>
        <div className="sidebar-section">Medical Devices</div>
        <div className="device-list">
          <div onClick={() => setDevice("All Devices")} style={{ padding: "10px 12px", borderRadius: "8px", fontSize: "13px", color: device === "All Devices" ? "#F6DBC0" : "#C9A8C0", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", marginBottom: 8, background: device === "All Devices" ? "rgba(147,80,115,0.25)" : "transparent", transition: "all 0.15s" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "currentColor", opacity: 0.6 }}></div>
            All Devices
          </div>
          {SECTIONS.map(section => (
            <SectionDropdown key={section.name} section={section} device={device} setDevice={setDevice} />
          ))}
        </div>

        <div className="sidebar-section">Recent Questions</div>
        <div style={{ padding: "0 12px", overflowY: "auto", maxHeight: "180px" }}>
          {recentQuestions.map((m, i) => (
            <div key={i} onClick={() => send(m.text)} style={{ padding: "8px 12px", borderRadius: "8px", fontSize: "12px", color: "rgba(201,168,192,0.7)", cursor: "pointer", marginBottom: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", transition: "all 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(80,45,85,0.4)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              💬 {m.text.length > 35 ? m.text.substring(0, 35) + "..." : m.text}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="user-pill" onClick={handleLogout} title="Click to sign out">
            <div className="user-avatar">{user?.photoURL ? <img src={user.photoURL} alt={userName} referrerPolicy="no-referrer" /> : userInitial}</div>
            <div><div className="user-name">{userName}</div><div className="user-role">Sign out</div></div>
          </div>
        </div>
      </div>

      <div className="chat-main">
        <div className="chat-header">
          <div>
            <div className="chat-header-title">{device === "All Devices" ? "All Medical Devices" : device.replace(/_/g, " ")}</div>
            <div className="chat-header-sub">{device !== "All Devices" && DEVICE_DESCRIPTIONS[device] ? DEVICE_DESCRIPTIONS[device] : "Ask questions or upload a report"}</div>
          </div>
          <div className="status-badge"><div className="status-dot"></div>API connected</div>
        </div>

        <div className="messages">
          {historyLoading
            ? <div className="history-loading">Loading your chat history…</div>
            : messages.map((m, i) => (
                <div key={i} className={`msg-row ${m.role}`}>
                  <div className={`msg-avatar ${m.role}`}>{m.role === "bot" ? "MA" : user?.photoURL ? <img src={user.photoURL} alt={userName} referrerPolicy="no-referrer" /> : userInitial}</div>
                  <div className={`bubble ${m.role}`}>{m.text}</div>
                </div>
              ))}
          {loading && <div className="msg-row"><div className="msg-avatar bot">MA</div><div className="bubble bot"><div className="typing-dots"><span></span><span></span><span></span></div></div></div>}
          <div ref={messagesEndRef} />
        </div>

        <div className="suggestions">
          {SUGGESTIONS.map(s => <div key={s} className="suggestion-chip" onClick={() => send(s)}>{s}</div>)}
        </div>

        <div className="input-area">
          <div className="input-row">
            <div className="input-wrap">
              <textarea className="chat-input" rows="1" placeholder="Ask about a medical device..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
            </div>
            <button className="upload-btn" onClick={() => document.getElementById("pdf-upload").click()} title="Upload PDF report">📄</button>
            <input id="pdf-upload" type="file" accept=".pdf" style={{ display: "none" }} onChange={uploadPDF} />
            <button className="send-btn" onClick={() => send()}>➤</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [page, setPage] = useState("login");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => { setUser(currentUser ?? null); });
    return () => unsubscribe();
  }, []);

  if (user === undefined) {
    return (<><style>{styles}</style><div className="auth-loading">Medi-Aid ✦</div></>);
  }

  return (
    <>
      <style>{styles}</style>
      {user  && <ChatPage user={user} />}
      {!user && page === "login"  && <LoginPage  onSwitch={() => setPage("signup")} />}
      {!user && page === "signup" && <SignupPage onSwitch={() => setPage("login")}  />}
    </>
  );
}