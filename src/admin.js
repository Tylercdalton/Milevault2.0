import { useState, Icon } from './shared.js';
import { adminUsers, adminTier } from './api.js';
import React from "react";

function AdminScreen({
  onBack,
  accent = '#007AFF'
}) {
  const [authed, setAuthed] = useState(false);
  const [pwd, setPwd] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const handleAuth = async () => {try{setUsers(await adminUsers(pwd));setAuthed(true);setPwdError('');}catch(e){setPwdError(e.message);}};
  const loadUsers = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await adminUsers(pwd);
      setUsers(data);
    } catch (e) {
      setFetchError('Failed to load users: ' + e.message);
    } finally {
      setLoading(false);
    }
  };
  const toggleTier = async u => {
    const newTier = u.tier === 'pro' ? 'free' : 'pro';
    try {
      await adminTier(pwd,u.id,newTier);
      setUsers(prev => prev.map(x => x.id === u.id ? {
        ...x,
        tier: newTier
      } : x));
    } catch (e) {}
  };
  const freeCount = users.filter(u => u.tier === 'free').length;
  const proCount = users.filter(u => u.tier === 'pro').length;
  if (!authed) return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--surface, #F2F2F7)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 32,
      fontFamily: 'Inter,-apple-system,sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 64,
      height: 64,
      borderRadius: 18,
      background: accent,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "lock",
    size: 28,
    color: "white"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 4
    }
  }, "Admin Access"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 28
    }
  }, "MileVault Beta Dashboard"), /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      maxWidth: 320,
      background: 'var(--card, white)',
      borderRadius: 14,
      boxShadow: '0 1px 8px rgba(0,0,0,0.08)',
      padding: '14px 16px',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: pwd,
    onChange: e => setPwd(e.target.value),
    type: "password",
    placeholder: "Admin password",
    onKeyDown: e => e.key === 'Enter' && handleAuth(),
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 16,
      fontFamily: 'Inter,sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none'
    }
  })), pwdError && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#FF3B30',
      marginBottom: 12
    }
  }, pwdError), /*#__PURE__*/React.createElement("button", {
    onClick: handleAuth,
    style: {
      width: '100%',
      maxWidth: 320,
      padding: '14px',
      borderRadius: 14,
      border: 'none',
      background: accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Enter"), /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    style: {
      marginTop: 12,
      background: 'none',
      border: 'none',
      color: 'var(--muted, #8E8E93)',
      fontSize: 14,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "\u2190 Back"));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--surface, #F2F2F7)',
      overflowY: 'auto',
      fontFamily: 'Inter,-apple-system,sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, #1a1a1a 0%, #3a3a3c 100%)`,
      padding: '52px 20px 20px',
      color: 'white'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    style: {
      background: 'rgba(255,255,255,0.15)',
      border: 'none',
      color: 'white',
      fontSize: 13,
      fontWeight: 600,
      padding: '6px 12px',
      borderRadius: 8,
      cursor: 'pointer',
      marginBottom: 12,
      fontFamily: 'inherit'
    }
  }, "\u2190 Back"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      marginBottom: 4
    }
  }, "Admin Dashboard"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'rgba(255,255,255,0.6)'
    }
  }, "MileVault Beta \xB7 Internal Only"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      marginTop: 16
    }
  }, [['Total Users', users.length, '#007AFF'], ['Free', freeCount, '#FF9500'], ['Pro', proCount, '#34C759']].map(([label, val, color]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    style: {
      flex: 1,
      background: 'rgba(255,255,255,0.1)',
      borderRadius: 12,
      padding: '10px 12px',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color
    }
  }, val), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      color: 'rgba(255,255,255,0.6)',
      marginTop: 2
    }
  }, label))))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 16px 100px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5
    }
  }, "Beta Users"), /*#__PURE__*/React.createElement("button", {
    onClick: loadUsers,
    style: {
      background: 'none',
      border: 'none',
      color: accent,
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Refresh")), loading && /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      color: 'var(--muted, #8E8E93)',
      padding: 40,
      fontSize: 14
    }
  }, "Loading\u2026"), fetchError && /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#FFF0EE',
      borderRadius: 12,
      padding: '12px 16px',
      fontSize: 13,
      color: '#FF3B30',
      marginBottom: 12
    }
  }, fetchError), !loading && users.map((u, i) => /*#__PURE__*/React.createElement("div", {
    key: u.id || i,
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      padding: '14px 16px',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 2
    }
  }, u.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 1
    }
  }, u.email), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 6
    }
  }, u.phone || '—'), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#C7C7CC'
    }
  }, "Joined ", u.created_at ? new Date(u.created_at).toLocaleDateString() : '—', u.referral_code && ` · Code: ${u.referral_code}`)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-end',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 800,
      padding: '4px 10px',
      borderRadius: 6,
      background: u.tier === 'pro' ? '#34C75920' : '#FF950020',
      color: u.tier === 'pro' ? '#34C759' : '#FF9500'
    }
  }, (u.tier || 'free').toUpperCase()), /*#__PURE__*/React.createElement("button", {
    onClick: () => toggleTier(u),
    style: {
      fontSize: 11,
      fontWeight: 600,
      padding: '4px 10px',
      borderRadius: 6,
      border: 'none',
      background: u.tier === 'pro' ? '#FF3B3015' : '#007AFF15',
      color: u.tier === 'pro' ? '#FF3B30' : '#007AFF',
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, u.tier === 'pro' ? 'Downgrade' : 'Upgrade'))))), !loading && users.length === 0 && !fetchError && /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      color: '#C7C7CC',
      padding: 40,
      fontSize: 14
    }
  }, "No users yet. They'll appear here when someone signs up.")));
}
export { AdminScreen };
