import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Eye, EyeOff, Mail, Lock, User, AlertCircle, Store, ShoppingBag, CheckCircle2 } from 'lucide-react';

const getValidReferrer = (newUserUid) => {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlRef = params.get('ref');
    if (urlRef && urlRef.length > 5 && urlRef !== newUserUid) {
      return urlRef;
    }

    const savedRef = JSON.parse(localStorage.getItem('bold_affiliate_ref') || 'null');
    if (
      savedRef?.uid &&
      savedRef.expiry > Date.now() &&
      savedRef.uid !== newUserUid
    ) {
      return savedRef.uid;
    }
  } catch (e) {
    console.warn('Could not read referral data:', e);
  }
  return null;
};

export default function AuthScreen({ initialMode = 'signin', setCurrentPage, onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(initialMode === 'signin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [hasReferral, setHasReferral] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'solo' // Default role selection ('solo' or 'merchant')
  });

  // Auto-open Sign Up mode if user arrived via a ?ref= recruiter link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refUid = params.get('ref');
    if (refUid && refUid.length > 5) {
      setIsLogin(false);
      setHasReferral(true);
    }
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  // --- FUNCTIONAL FORGOT PASSWORD HANDLER ---
  const handleForgotPassword = async () => {
    if (!formData.email) {
      setError('Please enter your email address above first, then click Forgot.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await sendPasswordResetEmail(auth, formData.email);
      setResetSent(true);
    } catch (err) {
      console.error("Password reset error:", err);
      let msg = err.message;
      if (err.code === 'auth/user-not-found') msg = 'No account found with this email address.';
      if (err.code === 'auth/invalid-email') msg = 'Please enter a valid email address.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResetSent(false);

    try {
      if (isLogin) {
        // LOGIN FLOW
        const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
        if (onLoginSuccess) {
          onLoginSuccess({
            uid: userCredential.user.uid,
            email: userCredential.user.email,
            displayName: userCredential.user.displayName,
            role: 'solo' // Fallback, App.jsx handles real Firestore role fetch
          });
        }
      } else {
        // SIGNUP FLOW
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        const newUid = userCredential.user.uid;

        // Update their display name
        await updateProfile(userCredential.user, {
          displayName: formData.name
        });

        // Capture valid affiliate / seller recruiter UID (blocks self-referrals)
        const referredBy = getValidReferrer(newUid);

        // Save user to Firestore (role starts as 'solo' to pass strict firestore.rules)
        await setDoc(doc(db, 'users', newUid), {
          uid: newUid,
          email: formData.email,
          name: formData.name,
          displayName: formData.name,
          role: 'solo',
          requestedRole: formData.role, // 'solo' or 'merchant' (CEO approves merchant KYC)
          status: 'Active',
          referredBy: referredBy || null,
          createdAt: serverTimestamp()
        });

        if (onLoginSuccess) {
          onLoginSuccess({
            uid: newUid,
            email: userCredential.user.email,
            displayName: formData.name,
            role: 'solo'
          });
        }
      }
    } catch (err) {
      console.error("Auth error:", err);
      let errorMessage = err.message;
      if (err.code === 'auth/invalid-credential') errorMessage = 'Incorrect email or password.';
      if (err.code === 'auth/email-already-in-use') errorMessage = 'This email is already registered.';
      if (err.code === 'auth/weak-password') errorMessage = 'Password must be at least 6 characters.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B132B] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#16223F] rounded-3xl shadow-2xl border border-slate-700 overflow-hidden">
        
        {/* Header */}
        <div className="p-8 text-center border-b border-slate-800">
          <img
            src="/bold-logo.png"
            alt="Bold.ng Logo"
            className="w-16 h-16 rounded-2xl mx-auto object-cover bg-[#04091E] border border-[#FF5A00]/40 shadow-[0_0_20px_rgba(255,90,0,0.4)] mb-4"
          />
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">
            {isLogin ? 'Welcome Back' : 'Join Bold.ng'}
          </h2>
          <p className="text-slate-400 mt-2 text-sm">
            {isLogin ? 'Enter your details to access your dashboard.' : 'Select your account type and start trading.'}
          </p>
          {!isLogin && hasReferral && (
            <span className="inline-block mt-3 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              ✓ Partner Referral Invite Applied
            </span>
          )}
        </div>

        {/* Form */}
        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-start gap-3">
              <AlertCircle className="text-red-400 shrink-0 mt-0.5" size={18} />
              <p className="text-sm font-medium text-red-400">{error}</p>
            </div>
          )}

          {resetSent && (
            <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/50 rounded-xl flex items-start gap-3">
              <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={18} />
              <p className="text-sm font-medium text-emerald-300">Password reset link sent! Check your email inbox.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Account Type Selector (Only for Signup) */}
            {!isLogin && (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Select Account Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'solo' })}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1 ${
                      formData.role === 'solo' 
                        ? 'bg-[#FF5A00]/20 border-[#FF5A00] text-white shadow-lg' 
                        : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <ShoppingBag size={14} className={formData.role === 'solo' ? 'text-[#FF5A00]' : 'text-slate-500'} /> Solo Seller
                    </div>
                    <span className="text-[10px] text-slate-400 leading-tight">Classified P2P listings</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'merchant' })}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1 ${
                      formData.role === 'merchant' 
                        ? 'bg-[#FF5A00]/20 border-[#FF5A00] text-white shadow-lg' 
                        : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Store size={14} className={formData.role === 'merchant' ? 'text-[#FF5A00]' : 'text-slate-500'} /> Merchant
                    </div>
                    <span className="text-[10px] text-slate-400 leading-tight">Storefront &amp; Payout Bank</span>
                  </button>
                </div>
              </div>
            )}

            {/* Name Input (Only for Signup) */}
            {!isLogin && (
              <div className="relative">
                <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Full Name / Store Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Chukwu Store"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-3 bg-white text-slate-900 font-medium rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#FF5A00] outline-none placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Email Input */}
            <div className="relative">
              <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-white text-slate-900 font-medium rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#FF5A00] outline-none placeholder-slate-400"
                />
              </div>
            </div>

            {/* Password Input with Eye Icon */}
            <div className="relative">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
                {isLogin && (
                  <button 
                    type="button" 
                    onClick={handleForgotPassword}
                    className="text-xs font-bold text-[#FF5A00] hover:text-orange-400 transition-colors cursor-pointer"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-11 pr-12 py-3 bg-white text-slate-900 font-medium rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#FF5A00] outline-none placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-xl font-black text-white text-sm uppercase tracking-wider transition-all shadow-lg ${
                loading ? 'bg-slate-600 cursor-not-allowed' : 'bg-[#FF5A00] hover:bg-orange-600 hover:shadow-[#FF5A00]/20 cursor-pointer'
              }`}
            >
              {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-slate-400">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                  setResetSent(false);
                }}
                className="font-bold text-[#FF5A00] hover:text-orange-400 transition-colors cursor-pointer"
              >
                {isLogin ? 'Sign Up Now' : 'Log In Instead'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}