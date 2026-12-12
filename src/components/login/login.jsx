import "./login.css";
import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../../lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { useUserStore } from "../../lib/userStore";
import { randomUsername } from "../../lib/names";

const friendlyError = (err) => {
  switch (err.code) {
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/weak-password": return "Password must be at least 6 characters.";
    case "auth/email-already-in-use": return "That email is already registered.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password": return "Incorrect email or password.";
    case "auth/operation-not-allowed": return "Email/password sign-in is not enabled in Firebase.";
    case "auth/too-many-requests": return "Too many attempts. Try again later.";
    default: return err.message;
  }
};

const Login = () => {
  const [username, setUsername] = useState(() => randomUsername());
  const [seed, setSeed] = useState("default");
  const [loading, setLoading] = useState(false);

  // This ensures the avatar changes as they type their name, until they shuffle
  useEffect(() => {
    if (username) setSeed(username);
  }, [username]);

  // new random Reddit-style name (the avatar follows the name)
  const handleShuffleName = (e) => {
    e.preventDefault();
    setUsername(randomUsername());
  };

  const handleShuffle = (e) => {
    e.preventDefault();
    const randomSeed = Math.random().toString(36).substring(7);
    setSeed(randomSeed);
  };

  const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;

  // --- FEATURE 1: LOGIN ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);
    const { email, password } = Object.fromEntries(formData);
    const cleanEmail = String(email || "").trim().toLowerCase();
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      toast.success("Welcome back!");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  // --- FEATURE 2: SIGN UP ---
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);
    const { username, email, password } = Object.fromEntries(formData);
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanUsername = String(username || "").trim();
    let createdUser = null;
    try {
      const res = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      createdUser = res.user;
      await setDoc(doc(db, "users", res.user.uid), {
        username: cleanUsername,
        email: cleanEmail,
        avatar: avatarUrl, // Saves the intelligent avatar URL
        id: res.user.uid,
        blocked: [],
        status: "active",
        lastActive: Date.now(),
        manualInactive: false,
        interlinkCount: 0,
        interlinkCooldownUntil: 0,
        cooldownPending: false
      });
      await setDoc(doc(db, "userchats", res.user.uid), { chats: [] });
      // onAuthStateChanged fires before the docs above exist, so load the profile now
      await useUserStore.getState().fetchUserInfo(res.user.uid);
      toast.success("Account created!");
    } catch (err) {
      // don't leave an Auth account behind without its Firestore profile
      if (createdUser) {
        try { await createdUser.delete(); } catch (delErr) { console.error(delErr); }
      }
      toast.error(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login">
      {/* LOGIN SECTION */}
      <div className="item">
        <h2>Welcome Back,</h2>
        <form onSubmit={handleLogin}>
          <input type="email" placeholder="Email" name="email" required />
          <input type="password" placeholder="Password" name="password" required minLength={6} />
          <button disabled={loading}>{loading ? "loading" : "Sign In"}</button>
        </form>
      </div>

      <div className="separator"></div>

      {/* SIGN UP SECTION */}
      <div className="item">
        <h2>Create an Account</h2>
        <form onSubmit={handleRegister}>
          <div className="avatar-preview">
            <img src={avatarUrl} alt="Avatar" />
            <button type="button" className="shuffle-btn" onClick={handleShuffle}>
              Shuffle avatar
            </button>
          </div>
          <div className="name-row">
            <input
              type="text"
              placeholder="Username"
              name="username"
              required
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <button type="button" className="dice-btn" onClick={handleShuffleName} title="Random username">
              🎲
            </button>
          </div>
          <input type="email" placeholder="Email" name="email" required />
          <input type="password" placeholder="Password" name="password" required minLength={6} />
          <button disabled={loading}>{loading ? "loading" : "Sign Up"}</button>
        </form>
      </div>
    </div>
  );
};

export default Login;