import React from "react";
import { Icon, fmtMi, fmtDate, useState } from './shared.js';
import { loadUser } from './account.js';

function DeleteConfirmModal({
  trip,
  accent,
  onCancel,
  onConfirm
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 300,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 18,
      padding: '24px 20px',
      width: '100%',
      maxWidth: 340
    },
    className: "pop-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: '50%',
      background: '#FFE5E2',
      margin: '0 auto 14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "trash",
    size: 26,
    color: "#FF3B30",
    strokeWidth: 2
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      textAlign: 'center',
      marginBottom: 8
    }
  }, "Delete this trip?"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--ink-secondary, #3a3a3c)',
      textAlign: 'center',
      marginBottom: 14,
      lineHeight: 1.5
    }
  }, trip.from, " \u2192 ", trip.to, /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'var(--muted, #8E8E93)'
    }
  }, fmtMi(trip.miles), " \xB7 ", fmtDate(trip.date))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#FFF8E6',
      border: '1px solid #FF950040',
      borderRadius: 10,
      padding: '10px 12px',
      marginBottom: 16,
      fontSize: 12,
      color: '#A35F00',
      lineHeight: 1.4
    }
  }, /*#__PURE__*/React.createElement("b", null, "Archived for until you permanently delete them."), " You can restore it from Settings \u2192 Archive. After until you permanently delete them it's permanently deleted."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onCancel,
    style: {
      flex: 1,
      padding: '13px',
      borderRadius: 12,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--ink, #1a1a1a)',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: onConfirm,
    style: {
      flex: 1,
      padding: '13px',
      borderRadius: 12,
      border: 'none',
      background: '#FF3B30',
      color: 'white',
      fontSize: 15,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Delete"))));
}

function PaywallModal({
  accent,
  tripsThisMonth,
  freeLimit,
  bonusMonths,
  onClose,
  onStartTrial,
  onSubscribe,
  onShowReferral
}) {
  const totalFreeMonths = 1 + bonusMonths; // trial + bonus
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 300,
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: '24px 24px 0 0',
      padding: '24px 20px 28px',
      width: '100%',
      maxHeight: '92%',
      overflowY: 'auto'
    },
    className: "slide-up-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 40,
      height: 4,
      borderRadius: 2,
      background: 'var(--border, #E5E5EA)',
      margin: '0 auto 18px'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      position: 'absolute',
      top: 18,
      right: 18,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 6,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 20,
    color: "#8E8E93"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'inline-flex',
      padding: '6px 12px',
      borderRadius: 20,
      background: `${accent}15`,
      color: accent,
      fontSize: 11,
      fontWeight: 800,
      marginBottom: 12,
      letterSpacing: 0.5
    }
  }, tripsThisMonth >= freeLimit ? `${freeLimit}/${freeLimit} FREE TRIPS USED` : 'UPGRADE TO PRO'), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 26,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 6,
      lineHeight: 1.15
    }
  }, "Unlimited trips. ", /*#__PURE__*/React.createElement("br", null), "Maximum deductions."), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)'
    }
  }, "Free plan: ", freeLimit, " trips/month. You've used ", tripsThisMonth, ".")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, ${accent} 0%, #5856D6 100%)`,
      borderRadius: 18,
      padding: '20px',
      color: 'white',
      marginBottom: 14,
      boxShadow: '0 8px 24px rgba(0,122,255,0.3)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: 1,
      opacity: 0.9,
      marginBottom: 6
    }
  }, "MILEVAULT PRO"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 6,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 38,
      fontWeight: 800,
      lineHeight: 1
    }
  }, "$9.99"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      opacity: 0.85
    }
  }, "/ month")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      opacity: 0.95,
      marginBottom: 14,
      lineHeight: 1.5
    }
  }, "\uD83C\uDF81 Get ", /*#__PURE__*/React.createElement("b", null, "30 days free"), " when you sign up", bonusMonths > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, " + ", /*#__PURE__*/React.createElement("b", null, bonusMonths, " bonus month", bonusMonths > 1 ? 's' : ''), " from referrals")), ['Unlimited trip logging', 'On-device route suggestions', 'Mileage reports for tax preparation', 'Multi-business entity tracking', 'Refer friends → earn free months'].map((f, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 18,
      height: 18,
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.25)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 11,
    color: "white",
    strokeWidth: 3
  })), f))), /*#__PURE__*/React.createElement("button", {
    onClick: onStartTrial,
    style: {
      width: '100%',
      padding: '15px',
      borderRadius: 14,
      border: 'none',
      background: accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      marginBottom: 8,
      fontFamily: 'inherit',
      boxShadow: `0 4px 14px ${accent}50`
    }
  }, "Start ", totalFreeMonths === 1 ? '30-day' : `${totalFreeMonths * 30}-day`, " Free Trial"), /*#__PURE__*/React.createElement("button", {
    onClick: onSubscribe,
    style: {
      width: '100%',
      padding: '13px',
      borderRadius: 14,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--ink, #1a1a1a)',
      fontSize: 14,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      marginBottom: 14,
      fontFamily: 'inherit'
    }
  }, "Paid Pro coming soon"), /*#__PURE__*/React.createElement("div", {
    onClick: onShowReferral,
    style: {
      background: '#E8F8EE',
      border: '1px solid #34C75940',
      borderRadius: 12,
      padding: '12px 14px',
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22
    }
  }, "\uD83C\uDF81"), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: '#0A8043'
    }
  }, "Refer a friend, get a free month"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#0A8043',
      opacity: 0.8
    }
  }, "No annual cap \xB7 They sign up paid \u2192 you earn 1 month")), /*#__PURE__*/React.createElement(Icon, {
    name: "chevronR",
    size: 14,
    color: "#34C759"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#C7C7CC',
      textAlign: 'center',
      marginTop: 12
    }
  }, "No payment collected. Trial ends automatically.")));
}

function ReferralModal({
  accent,
  bonusMonths,
  onClose,
  onAddBonus
}) {
  const [code] = useState(()=>loadUser()?.referralCode||'');
  const [copied,setCopied]=useState(false);
  const [referrals]=useState([]);
  const earnedCount = referrals.filter(r => r.earned).length;
  const copyCode = () => {
    navigator.clipboard?.writeText(new URL("?ref="+encodeURIComponent(code),location.href).href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 300,
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: '24px 24px 0 0',
      padding: '24px 20px 28px',
      width: '100%',
      maxHeight: '92%',
      overflowY: 'auto'
    },
    className: "slide-up-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 40,
      height: 4,
      borderRadius: 2,
      background: 'var(--border, #E5E5EA)',
      margin: '0 auto 18px'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      position: 'absolute',
      top: 18,
      right: 18,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 6,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 20,
    color: "#8E8E93"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 18
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 38,
      marginBottom: 8
    }
  }, "\uD83C\uDF81"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 6
    }
  }, "Give a month, get a month"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      lineHeight: 1.5,
      padding: '0 12px'
    }
  }, "Friends get 30 days free. When they upgrade to Pro, you get ", /*#__PURE__*/React.createElement("b", null, "1 free month"), " added to your plan. No cap.")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 18
    }
  }, [['Referred', referrals.length, '#007AFF'], ['Earned', earnedCount, '#34C759'], ['Bonus mo.', bonusMonths, '#FF9500']].map(([l, v, c]) => /*#__PURE__*/React.createElement("div", {
    key: l,
    style: {
      flex: 1,
      background: '#F8F9FB',
      borderRadius: 12,
      padding: '12px 8px',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      color: c
    }
  }, v), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 600,
      marginTop: 2
    }
  }, l)))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, ${accent}15, ${accent}05)`,
      border: `1.5px dashed ${accent}50`,
      borderRadius: 14,
      padding: 14,
      marginBottom: 14,
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 700,
      letterSpacing: 0.5,
      marginBottom: 6
    }
  }, "YOUR REFERRAL CODE"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      color: accent,
      letterSpacing: 2,
      fontFamily: 'SF Mono, monospace'
    }
  }, code)), /*#__PURE__*/React.createElement("button", {
    onClick: copyCode,
    style: {
      width: '100%',
      padding: '14px',
      borderRadius: 12,
      border: 'none',
      background: copied ? '#34C759' : accent,
      color: 'white',
      fontSize: 15,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      marginBottom: 8,
      fontFamily: 'inherit',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: copied ? 'check' : 'share',
    size: 16,
    color: "white",
    strokeWidth: 2.5
  }), copied ? 'Link Copied!' : 'Copy Invite Link'), /*#__PURE__*/React.createElement("button", {
    disabled:true,
    style: {
      width: '100%',
      padding: '12px',
      borderRadius: 12,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--ink-secondary, #3a3a3c)',
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      marginBottom: 18,
      fontFamily: 'inherit'
    }
  }, "Referral rewards coming soon"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      letterSpacing: 0.5,
      marginBottom: 8,
      textTransform: 'uppercase'
    }
  }, "Your Referrals"), referrals.map((r, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 0',
      borderBottom: i < referrals.length - 1 ? '0.5px solid #F0F0F5' : 'none'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: '50%',
      background: r.earned ? '#34C75920' : '#F2F2F7',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 13,
      fontWeight: 700,
      color: r.earned ? '#34C759' : '#8E8E93'
    }
  }, r.name.split(' ').map(n => n[0]).join('')), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)'
    }
  }, r.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: r.earned ? '#34C759' : '#8E8E93'
    }
  }, r.status, " \xB7 ", r.date)), r.earned && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: '#34C759',
      background: '#E8F8EE',
      padding: '4px 8px',
      borderRadius: 6
    }
  }, "+1 mo")))));
}

function ArchiveModal({
  accent,
  archive,
  onClose,
  onRestore,
  onPurge
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--card, white)',
      zIndex: 250,
      overflowY: 'auto'
    },
    className: "slide-up-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      padding: '56px 16px 16px',
      position: 'sticky',
      top: 0,
      zIndex: 1,
      borderBottom: '0.5px solid #E5E5EA'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      position: 'absolute',
      top: 50,
      right: 16,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 6,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 20,
    color: "#3a3a3c"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)'
    }
  }, "Archive"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginTop: 2
    }
  }, "Deleted trips remain until you permanently delete them")), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px'
    }
  }, archive.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '60px 20px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 64,
      height: 64,
      borderRadius: '50%',
      background: 'var(--surface, #F2F2F7)',
      margin: '0 auto 14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "trash",
    size: 28,
    color: "#C7C7CC"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 6
    }
  }, "Archive is empty"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      lineHeight: 1.5
    }
  }, "Deleted trips will appear here for until you permanently delete them before being permanently removed.")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#FFF8E6',
      border: '1px solid #FF950040',
      borderRadius: 10,
      padding: '10px 12px',
      marginBottom: 12,
      fontSize: 12,
      color: '#A35F00',
      lineHeight: 1.4
    }
  }, "\u23F3 Trips here are recoverable. Permanently delete them only when you are sure — that cannot be undone."), archive.map((a, i) => {
    const days = 0;
    const urgent = false;
    return /*#__PURE__*/React.createElement("div", {
      key: a.trip.id,
      style: {
        background: 'var(--card, white)',
        borderRadius: 14,
        padding: '12px 14px',
        marginBottom: 8,
        boxShadow: '0 1px 4px rgba(0,0,0,0.05)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 14,
        fontWeight: 600,
        color: 'var(--ink, #1a1a1a)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
      }
    }, a.trip.from, " \u2192 ", a.trip.to), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: 'var(--muted, #8E8E93)',
        marginTop: 2
      }
    }, fmtMi(a.trip.miles), " \xB7 ", fmtDate(a.trip.date), " \xB7 ", a.trip.category)), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        padding: '4px 8px',
        borderRadius: 6,
        background: urgent ? '#FFE5E2' : '#F2F2F7',
        color: urgent ? '#C5281C' : '#8E8E93'
      }
    }, "Archived")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => onRestore(a.trip.id),
      style: {
        flex: 1,
        padding: '8px',
        borderRadius: 8,
        border: `1px solid ${accent}`,
        background: 'var(--card, white)',
        color: accent,
        fontSize: 12,
        fontWeight: 600,
        cursor: 'pointer',
        outline: 'none',
        fontFamily: 'inherit'
      }
    }, "Restore"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        if (window.confirm('Permanently delete? This cannot be undone.')) onPurge(a.trip.id);
      },
      style: {
        flex: 1,
        padding: '8px',
        borderRadius: 8,
        border: '1px solid #FFB3AC',
        background: 'var(--card, white)',
        color: '#FF3B30',
        fontSize: 12,
        fontWeight: 600,
        cursor: 'pointer',
        outline: 'none',
        fontFamily: 'inherit'
      }
    }, "Delete forever")));
  }))));
}
export { DeleteConfirmModal, PaywallModal, ReferralModal, ArchiveModal };
