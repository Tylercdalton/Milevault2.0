import React from "react";
import { PrefsContext, useState, Icon, BUSINESS_INFO } from './shared.js';
import { rateSummary } from './domain.js';
import { openInstallHelp, isIosDevice, isInstalledApp } from './ios.js';

function SettingsScreen({
  accent,
  dark,
  onToggleDark,
  plan = 'free',
  trialEndsAt,
  proUntil,
  bonusMonths = 0,
  tripsThisMonth = 0,
  freeLimit = 5,
  archiveCount = 0,
  onShowArchive,
  onShowPaywall,
  onShowReferral,
  user,
  onShowAdmin,
  onSignOut,
  onShowEntities,onShowBenefits,onShowDeveloper,onShowBackup
}) {
  const {prefs,setPrefs} = React.useContext(PrefsContext);
  const setPref = (k,v) => setPrefs(p=>({...p,[k]:v}));
  const [versionTaps, setVersionTaps] = useState(0);
  const handleVersionTap = () => {
    const next = versionTaps + 1;
    setVersionTaps(next);
    if (next >= 7) {
      setVersionTaps(0);
      onShowDeveloper && onShowDeveloper();
    }
  };
  const planLabel = plan === 'pro' ? 'Pro' : plan === 'trial' ? 'Free Trial' : 'Free';
  const planColor = plan === 'pro' ? '#34C759' : plan === 'trial' ? '#FF9500' : '#8E8E93';
  const trialDaysLeft = trialEndsAt ? Math.max(0, Math.ceil((trialEndsAt - Date.now()) / (24 * 60 * 60 * 1000))) : 0;
  const Toggle = ({
    on,
    onToggle, label
  }) => /*#__PURE__*/React.createElement("button", {
    type:'button',role:'switch','aria-checked':on,'aria-label':label,onClick: onToggle,
    style: {
      width: 44, minHeight:26,border:0,
      height: 26,
      borderRadius: 13,
      background: on ? '#34C759' : '#E5E5EA',
      position: 'relative',
      cursor: 'pointer',
      transition: 'background 0.2s'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 3,
      left: on ? 21 : 3,
      width: 20,
      height: 20,
      borderRadius: '50%',
      background: 'var(--card, white)',
      boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
      transition: 'left 0.2s'
    }
  }));
  const Row = ({
    label,
    detail,
    icon,
    iconBg,
    action
  }) => /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      padding: '12px 16px',
      borderBottom: '0.5px solid #F0F0F5',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 32,
      height: 32,
      borderRadius: 8,
      background: iconBg || '#F2F2F7',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 16,
    color: iconBg ? 'white' : '#8E8E93'
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 500,
      color: 'var(--ink, #1a1a1a)'
    }
  }, label), detail && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginTop: 1
    }
  }, detail)), action || /*#__PURE__*/React.createElement(Icon, {
    name: "chevronR",
    size: 14,
    color: "#C7C7CC"
  }));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      paddingBottom: 100
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      margin: '12px 16px',
      borderRadius: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      padding: '16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: '50%',
      background: `linear-gradient(135deg, ${accent}, #5856D6)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'white',
      fontSize: 20,
      fontWeight: 800
    }
  }, user ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?')), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 17,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, user ? user.name : 'Guest'), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, user ? user.email : ''), user && user.phone && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#C7C7CC',
      marginTop: 1
    }
  }, user.phone))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      borderTop: '0.5px solid #F0F0F5'
    }
  }, [[planLabel, 'star', planColor, onShowPaywall], ['Referrals', 'share', '#34C759', onShowReferral], ['Local vault', 'lock', '#FF9500', null]].map(([l, icon, color, action]) => /*#__PURE__*/React.createElement("div", {
    key: l,
    onClick: action || undefined,
    style: {
      flex: 1,
      padding: '12px 8px',
      textAlign: 'center',
      borderRight: '0.5px solid #F0F0F5',
      cursor: action ? 'pointer' : 'default'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 18,
    color: color
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      fontWeight: 600,
      color: 'var(--ink-secondary, #3a3a3c)',
      marginTop: 4
    }
  }, l))))), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '0 16px 12px',
      borderRadius: 16,
      overflow: 'hidden',
      background: plan === 'pro' ? `linear-gradient(135deg, ${accent} 0%, #5856D6 100%)` : plan === 'trial' ? 'linear-gradient(135deg, #FF9500 0%, #FF3B30 100%)' : 'var(--card, white)',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      color: plan === 'free' ? 'var(--ink)' : 'white'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 800,
      padding: '3px 8px',
      borderRadius: 6,
      background: plan === 'free' ? '#F2F2F7' : 'rgba(255,255,255,0.25)',
      color: plan === 'free' ? planColor : 'white',
      letterSpacing: 0.5
    }
  }, planLabel.toUpperCase()), plan === 'trial' && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      opacity: 0.9
    }
  }, trialDaysLeft, " days left")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      opacity: 0.85
    }
  }, plan === 'free' ? `${tripsThisMonth}/${freeLimit} trips this month` : 'Unlimited')), plan === 'free' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      marginBottom: 4
    }
  }, "Upgrade to MileVault Pro"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 12,
      lineHeight: 1.4
    }
  }, "30-day local trial · Payments not available"), /*#__PURE__*/React.createElement("button", {
    onClick: onShowPaywall,
    style: {
      width: '100%',
      padding: '11px',
      borderRadius: 10,
      border: 'none',
      background: accent,
      color: 'white',
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Start 30-day Free Trial")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      marginBottom: 2
    }
  }, "Local access ", bonusMonths > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      opacity: 0.85
    }
  }, "+ ", bonusMonths, " bonus mo.")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      opacity: 0.9,
      marginBottom: 10
    }
  }, plan === 'trial' ? 'Returns to free after trial' : 'Access expires on the recorded date'), /*#__PURE__*/React.createElement("button", {
    onClick: onShowReferral,
    style: {
      width: '100%',
      padding: '10px',
      borderRadius: 10,
      border: 'none',
      background: 'rgba(255,255,255,0.2)',
      color: 'white',
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6
    }
  }, "\uD83C\uDF81 Refer friends \u2192 free months")))), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '0 16px 12px',
      background: 'var(--card, white)',
      borderRadius: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '10px 16px',
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: 0.5
    }
  }, "Preferences"), /*#__PURE__*/React.createElement(Row, {
    label: "Route suggestions",
    detail: "On-device suggestions from previous trips",
    icon: "map", iconBg: accent,
    action: React.createElement(Toggle,{label:'Route suggestions',on:prefs.aiSuggestions,onToggle:()=>setPref('aiSuggestions',!prefs.aiSuggestions)})
  }), React.createElement(Row,{
    label:"IRS reminders", icon:"report", iconBg:accent,
    action:React.createElement(Toggle,{label:'IRS reminders',on:prefs.irsAutoCheck,onToggle:()=>setPref('irsAutoCheck',!prefs.irsAutoCheck)})
  }), React.createElement(Row,{
    label: "Dark Mode",
    icon: "settings",
    iconBg: "#3a3a3c",
    action: /*#__PURE__*/React.createElement(Toggle, {
      label:'Dark Mode',on: dark,
      onToggle: onToggleDark
    })
  }), React.createElement("div",{style:{padding:"14px 16px",fontWeight:650}},"Visible trip categories"), ...["Business","Medical","Charity","Moving","Personal"].map(category=>React.createElement(Row,{key:category,label:category,icon:"list",action:React.createElement(Toggle,{label:"Show "+category,on:!(prefs.hiddenCategories||[]).includes(category),onToggle:()=>setPrefs(p=>({...p,hiddenCategories:(p.hiddenCategories||[]).includes(category)?p.hiddenCategories.filter(c=>c!==category):[...(p.hiddenCategories||[]),category]}))})})),React.createElement("p",{style:{padding:"8px 16px 14px",fontSize:12,color:"var(--muted)"}},"Hidden categories remain saved. Reports include all categories unless filtered."),React.createElement("button",{className:"quiet",onClick:onShowBenefits},"Benefits & referrals")) , /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '0 16px 12px',
      background: 'var(--card, white)',
      borderRadius: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '10px 16px',
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: 0.5
    }
  }, "Account"), isIosDevice() && !isInstalledApp() && /*#__PURE__*/React.createElement("div", {
    onClick: openInstallHelp,
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(Row, {
    label: "Add to Home Screen",
    detail: "Install MileVault from Safari Share",
    icon: "download",
    iconBg: "#007AFF"
  })), React.createElement("button",{className:"quiet",onClick:onShowBackup},"Backup & transfer"), React.createElement("button",{onClick:onShowArchive,style:{width:"100%",textAlign:"left",background:"none",border:0,color:"var(--ink)"}},React.createElement(Row,{label:"Archive",detail:archiveCount+" deleted trips",icon:"archive",iconBg:accent})), React.createElement("div",{style:{padding:"12px 16px",color:"var(--ink)",borderBottom:"1px solid var(--border)"}},React.createElement("label",{htmlFor:"default-entity"},"Default business"),React.createElement("select",{id:"default-entity",value:prefs.defaultBusiness,onChange:e=>setPref("defaultBusiness",e.target.value),style:{width:"100%",marginTop:6,padding:8,borderRadius:8}},React.createElement("option",{value:""},"None"),Object.keys(BUSINESS_INFO).map(k=>React.createElement("option",{key:k,value:k},k)))), /*#__PURE__*/React.createElement("div", {
    onClick: onShowEntities,
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(Row, {
    label: "Business Entities",
    detail: Object.keys(BUSINESS_INFO).join(' · ') || 'No entities yet',
    icon: "building",
    iconBg: "#007AFF"
  })), /*#__PURE__*/React.createElement("div", {
    onClick: () => alert(rateSummary('2026') + '\nMoving: qualifying moves only.'),
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(Row, {
    label: "IRS Rate Info",
    detail: "2026 rates",
    icon: "dollar",
    iconBg: "#FF9500"
  })), /*#__PURE__*/React.createElement("div", {
    onClick: () => alert('To export your trips, go to the Reports tab and tap CSV / Excel, IRS Format, or PDF Report.'),
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(Row, {
    label: "Export Data",
    detail: "Go to Reports to export",
    icon: "report",
    iconBg: "#5856D6"
  })), /*#__PURE__*/React.createElement("div", {
    onClick: () => {
      window.location.href = 'mailto:tdalton508@gmail.com?subject=MileVault Support';
    },
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(Row, {
    label: "Help & Support",
    detail: "Email Tyler",
    icon: "help",
    iconBg: "#8E8E93"
  })), /*#__PURE__*/React.createElement("div", {
    onClick: () => alert('MileVault Pro Privacy Policy:\n\nYour trip data is stored only on your device. We collect your name, email, and phone at signup to manage your account. Trip data, GPS routes, and mileage details never leave your device. We do not sell your data.'),
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement(Row, {
    label: "Privacy Policy",
    icon: "lock",
    iconBg: "#3a3a3c"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '0 16px',
      background: 'var(--card, white)',
      borderRadius: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onSignOut,
    style: {
      padding: '14px 16px',
      width: '100%',
      background: 'none',
      border: 'none',
      color: '#FF3B30',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Sign Out")), /*#__PURE__*/React.createElement("div", {
    onClick: handleVersionTap,
    style: {
      textAlign: 'center',
      marginTop: 20,
      fontSize: 11,
      color: '#C7C7CC',
      cursor: 'default',
      userSelect: 'none',
      paddingBottom: 8
    }
  }, "MileVault Pro v3.0.0-beta.3 \xB7 Tax Year 2026 \xB7 Mileage records", versionTaps > 0 && versionTaps < 7 && /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 6,
      color: accent
    }
  }, 7 - versionTaps, " more\u2026")));
}
export { SettingsScreen };
