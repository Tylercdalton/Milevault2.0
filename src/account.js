import { read } from './domain.js';
import { useState, Icon } from './shared.js';
import { register, login } from './api.js';
import React from "react";

const loadUser = () => {
  try {
    const u = JSON.parse(localStorage.getItem('mv_user') || 'null');
    // Invalidate old accounts missing required fields
    if (u && (!u.phone || !u.email)) {
      localStorage.removeItem('mv_user');
      return null;
    }
    return u;
  } catch {
    return null;
  }
};

const vaultMatches = email => {const owner=localStorage.getItem('mv_owner')||read('mv_user',{})?.email;return !owner||owner.toLowerCase()===email.trim().toLowerCase();};

const saveUser = u => {localStorage.setItem('mv_owner',u.email.toLowerCase());localStorage.setItem('mv_user',JSON.stringify(u));};

function RegistrationScreen({
  onComplete,
  accent = '#007AFF'
}) {
  const [mode, setMode] = useState('welcome'); // welcome | signup | login | approved
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    code: '',
    password: '',
    agree: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm(f => ({
    ...f,
    [k]: v
  }));
  const handleSignup = async () => {
    if (!form.name.trim()) return setError('Please enter your name');
    if (!form.email.trim() || !form.email.includes('@')) return setError('Please enter a valid email');
    if (!form.phone.trim()) return setError('Please enter your phone number');
    if(!form.code.trim()) return setError('Enter your beta access code.');
    if(form.password.length<10)return setError('Use a password with at least 10 characters.');
    if(!vaultMatches(form.email))return setError('This browser already contains another account’s vault. Use a different browser profile.');
    if (!form.agree) return setError('Please agree to the terms to continue');
    setError('');
    setLoading(true);
    const referralCode = Math.random().toString(36).substr(2, 8).toUpperCase();
    const userData = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      tier: 'free',
      referral_code: referralCode
    };
    try {
      const profile=await register(userData,form.code,form.password);
      saveUser(profile);
      setMode('approved'); setTimeout(onComplete,400);
    }catch(e){setError(e.message);}finally{setLoading(false);}
  };
  const handleLogin = async () => {
    if(!vaultMatches(form.email))return setError('This browser already contains another account’s vault.');
    setLoading(true);
    try{saveUser(await login(form.email,form.password));onComplete();}
    catch(e){setError(e.message);}finally{setLoading(false);}
  };
  if (mode === 'approved') return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: `linear-gradient(135deg, ${accent} 0%, #5856D6 100%)`,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Inter, -apple-system, sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 80,
      height: 80,
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20
    },
    className: "pop-anim"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 40,
    color: "white",
    strokeWidth: 3
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      color: 'white',
      marginBottom: 8
    }
  }, "You're in!"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.8)'
    }
  }, "Welcome to MileVault Beta"));
  if (mode === 'welcome') return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: `linear-gradient(160deg, ${accent} 0%, #5856D6 100%)`,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 24px',
      fontFamily: 'Inter, -apple-system, sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 80,
      height: 80,
      borderRadius: 24,
      background: 'rgba(255,255,255,0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 24,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "car",
    size: 40,
    color: "white",
    strokeWidth: 2
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 32,
      fontWeight: 800,
      color: 'white',
      marginBottom: 8,
      textAlign: 'center'
    }
  }, "MileVault Pro"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      color: 'rgba(255,255,255,0.8)',
      marginBottom: 48,
      textAlign: 'center',
      lineHeight: 1.5
    }
  }, "Track every mile. Maximize every deduction."), /*#__PURE__*/React.createElement("button", {
    onClick: () => setMode('signup'),
    style: {
      width: '100%',
      maxWidth: 360,
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: 'var(--card, white)',
      color: accent,
      fontSize: 16,
      fontWeight: 800,
      cursor: 'pointer',
      outline: 'none',
      marginBottom: 12,
      fontFamily: 'inherit',
      boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
    }
  }, "Join Beta \u2192"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setMode('login'),
    style: {
      width: '100%',
      maxWidth: 360,
      padding: '16px',
      borderRadius: 14,
      border: '1.5px solid rgba(255,255,255,0.4)',
      background: 'transparent',
      color: 'white',
      fontSize: 16,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Sign In"), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 32,
      fontSize: 11,
      color: 'rgba(255,255,255,0.5)',
      textAlign: 'center'
    }
  }, "Beta v3.0 \xB7 By invitation only"));
  if (mode === 'login') return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: 'var(--surface, #F2F2F7)',
      overflowY: 'auto',
      fontFamily: 'Inter, -apple-system, sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(160deg, ${accent} 0%, #5856D6 100%)`,
      padding: '60px 24px 32px',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 26,
      fontWeight: 800,
      color: 'white'
    }
  }, "Welcome Back"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.75)',
      marginTop: 4
    }
  }, "Enter the email you signed up with")), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '24px 20px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 600,
      marginBottom: 4
    }
  }, "EMAIL ADDRESS"), /*#__PURE__*/React.createElement("input", {
    value: form.email,
    onChange: e => set('email', e.target.value),
    placeholder: "your@email.com",
    type: "email",
    autoFocus: true,
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 16,
      fontFamily: 'Inter,sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none',
      padding: '4px 0'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 20,
      paddingLeft: 4
    }
  }, "Use the same email you registered with during sign up."), React.createElement("input",{type:"password",value:form.password,onChange:e=>set("password",e.target.value),placeholder:"Password",autoComplete:"current-password",style:{width:"100%",padding:14,marginBottom:12,borderRadius:12,border:"1px solid #ccc"}}), error && /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#FFF0EE',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 13,
      color: '#FF3B30',
      marginBottom: 14
    }
  }, error), /*#__PURE__*/React.createElement("button", {
    onClick: handleLogin,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit',
      boxShadow: `0 4px 14px ${accent}50`
    }
  }, "Sign In"), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      margin: '16px 0 8px',
      fontSize: 13,
      color: 'var(--muted, #8E8E93)'
    }
  }, "Don't have an account?"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setError('');
      setMode('signup');
    },
    style: {
      width: '100%',
      padding: '14px',
      borderRadius: 14,
      border: `1.5px solid ${accent}`,
      background: 'none',
      color: accent,
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Create Account"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setError('');
      setMode('welcome');
    },
    style: {
      width: '100%',
      padding: '14px',
      borderRadius: 14,
      border: 'none',
      background: 'none',
      color: 'var(--muted, #8E8E93)',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      outline: 'none',
      marginTop: 4,
      fontFamily: 'inherit'
    }
  }, "\u2190 Back")));

  // signup mode
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      inset: 0,
      background: 'var(--surface, #F2F2F7)',
      overflowY: 'auto',
      fontFamily: 'Inter, -apple-system, sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(160deg, ${accent} 0%, #5856D6 100%)`,
      padding: '60px 24px 32px',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 26,
      fontWeight: 800,
      color: 'white'
    }
  }, "Create Account"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.75)',
      marginTop: 4
    }
  }, "Beta access required")), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '24px 20px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 16
    }
  }, [['name', 'FULL NAME', 'text', 'Your name'], ['email', 'EMAIL', 'email', 'your@email.com'], ['phone', 'PHONE', 'tel', '(555) 000-0000'],['password','PASSWORD (10+ characters)','password','Password']].map(([k, label, type, ph]) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      padding: '14px 16px',
      borderBottom: '0.5px solid #F0F0F5'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 600,
      marginBottom: 4
    }
  }, label), /*#__PURE__*/React.createElement("input", {
    value: form[k],
    onChange: e => set(k, e.target.value),
    placeholder: ph,
    type: type,
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 16,
      fontFamily: 'Inter,sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none',
      padding: '4px 0'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 600,
      marginBottom: 4
    }
  }, "BETA ACCESS CODE"), /*#__PURE__*/React.createElement("input", {
    value: form.code,
    onChange: e => set('code', e.target.value.toUpperCase()),
    placeholder: "Enter code from Tyler",
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 16,
      fontFamily: 'Inter,sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none',
      padding: '4px 0',
      letterSpacing: 2,
      fontWeight: 700
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '14px 16px',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 16,
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12
    },
    onClick: () => set('agree', !form.agree)
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 24,
      height: 24,
      borderRadius: 6,
      border: `2px solid ${form.agree ? accent : '#C7C7CC'}`,
      background: form.agree ? accent : 'white',
      flexShrink: 0,
      marginTop: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer'
    }
  }, form.agree && /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 14,
    color: "white",
    strokeWidth: 3
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--ink-secondary, #3a3a3c)',
      lineHeight: 1.5,
      cursor: 'pointer'
    }
  }, "I agree to the ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: accent,
      fontWeight: 600
    }
  }, "Terms of Use"), " and confirm this is a beta version for testing purposes.")), error && /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#FFF0EE',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 13,
      color: '#FF3B30',
      marginBottom: 14
    }
  }, error), /*#__PURE__*/React.createElement("button", {
    onClick: handleSignup,
    disabled: loading,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: loading ? '#C7C7CC' : accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: loading ? 'not-allowed' : 'pointer',
      outline: 'none',
      fontFamily: 'inherit',
      boxShadow: loading ? 'none' : `0 4px 14px ${accent}50`
    }
  }, loading ? 'Creating account…' : 'Join Beta'), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setError('');
      setMode('welcome');
    },
    style: {
      width: '100%',
      padding: '14px',
      borderRadius: 14,
      border: 'none',
      background: 'none',
      color: 'var(--muted, #8E8E93)',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      outline: 'none',
      marginTop: 8,
      fontFamily: 'inherit'
    }
  }, "\u2190 Back")));
}
export { loadUser, vaultMatches, saveUser, RegistrationScreen };
