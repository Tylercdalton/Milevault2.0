import { useState, Icon, PARTNERS } from './shared.js';
import React from "react";
import { loadUser } from './account.js';

function BenefitsScreen({
  accent
}) {
  const [expanded, setExpanded] = useState(null);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      paddingBottom: 100
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(150deg, ${accent} 0%, #5856D6 100%)`,
      padding: '20px 20px 28px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'white',
      fontSize: 22,
      fontWeight: 800,
      marginBottom: 4
    }
  }, "Exclusive Benefits"), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.75)',
      fontSize: 13,
      lineHeight: 1.5
    }
  }, "Explore potential partner offers. Confirm pricing and availability directly with the provider.")), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '16px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '14px 16px',
      display: 'flex',
      gap: 12,
      alignItems: 'center',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 40,
      height: 40,
      borderRadius: 12,
      background: '#FFD60015',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "gift",
    size: 20,
    color: "#FFD600"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)'
    }
  }, "Refer & Earn"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)'
    }
  }, "Your code: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: accent
    }
  }, loadUser()?.referralCode || "Not available"), " · Invite friends")), /*#__PURE__*/React.createElement("button", {
    onClick:()=>navigator.clipboard?.writeText(new URL('?ref='+encodeURIComponent(loadUser()?.referralCode||''),location.href).href),
    style: {
      padding: '7px 12px',
      background: `${accent}15`,
      borderRadius: 8,
      border: 'none',
      color: accent,
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Share"))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: '#6B6B6B',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 10
    }
  }, "Partner Offers"), PARTNERS.map((p, i) => /*#__PURE__*/React.createElement("div", {
    key: p.name,
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      marginBottom: 10,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setExpanded(expanded === i ? null : i),
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      padding: '14px 16px',
      width: '100%',
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      outline: 'none'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 46,
      height: 46,
      borderRadius: 12,
      background: p.color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'white',
      fontSize: 15,
      fontWeight: 800
    }
  }, p.name[0])), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      textAlign: 'left'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      marginBottom: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)'
    }
  }, p.name), /*#__PURE__*/React.createElement("span", {
    style: {
      padding: '1px 7px',
      background: `${accent}15`,
      borderRadius: 10,
      fontSize: 9,
      fontWeight: 700,
      color: accent,
      textTransform: 'uppercase'
    }
  }, p.badge)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)'
    }
  }, p.category)), /*#__PURE__*/React.createElement(Icon, {
    name: expanded === i ? 'chevronL' : 'chevronR',
    size: 16,
    color: "#C7C7CC"
  })), expanded === i && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 16px 14px',
      borderTop: '0.5px solid #F0F0F5'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: 'var(--ink-secondary, #3a3a3c)',
      lineHeight: 1.55,
      margin: '12px 0'
    }
  }, p.desc), /*#__PURE__*/React.createElement("button", {
    style: {
      padding: '11px 20px',
      background: p.color,
      border: 'none',
      borderRadius: 10,
      color: 'white',
      fontSize: 14,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      width: '100%'
    },
    onClick: () => p.url && window.open(p.url, '_blank')
  }, "Get Offer \u2192"))))));
}
export { BenefitsScreen };
