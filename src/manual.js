import React from "react";
import { PrefsContext, useState, useRef, getCurrentAddress, aiSuggest, irsCheck, Icon, fmt$, CAT_COLORS, BUSINESS_INFO } from './shared.js';
import { localDate, deduction, IRS_RATES, rateFor } from './domain.js';

function AddTripScreen({
  accent,
  onSave,
  onClose,
  allTrips = []
}) {
  const {
    prefs
  } = React.useContext(PrefsContext);
  const [step, setStep] = useState(1); // 1=route, 2=details, 3=confirm
  const [form, setForm] = useState({
    from: '',
    to: '',
    miles: '',
    category: 'Business',
    purpose: '',
    notes:'',
    date: localDate(),
    entity: prefs.defaultBusiness || '',
    photo: null // { name, dataUrl, type }
  });
  const [saved, setSaved] = useState(false);
  const [aiDismissed, setAiDismissed] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsField, setGpsField] = useState(null); // 'from' | 'to'
  const fileRef = useRef(null);
  const handleGPS = async field => {
    setGpsLoading(true);
    setGpsField(field);
    try {
      const addr = await getCurrentAddress();
      set(field, addr);
    } catch (e) {
      alert('Could not get location: ' + e + '\nMake sure location is enabled for your browser.');
    } finally {
      setGpsLoading(false);
      setGpsField(null);
    }
  };
  const set = (k, v) => setForm(f => ({
    ...f,
    [k]: v
  }));
  const ded = parseFloat(form.miles) ? deduction(parseFloat(form.miles), form.category, form.date) : 0;

  // Live AI suggestion (when user has filled some text but not committed category yet)
  const suggestion = prefs.aiSuggestions && (form.from || form.to || form.purpose) ? aiSuggest(form, allTrips) : null;
  const showAI = suggestion && !aiDismissed && (suggestion.category && suggestion.category !== form.category || suggestion.business && suggestion.business !== form.entity);
  const irs = irsCheck(form);
  const handlePhoto = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>1000000){alert('Choose a JPG, PNG or WebP image under 1 MB to keep local storage available.');return;}
    const reader = new FileReader();
    reader.onload = () => set('photo', {
      name: file.name,
      dataUrl: reader.result,
      type: file.type
    });
    reader.readAsDataURL(file);
  };
  const handleSave = () => {
    if(onSave(form)){setSaved(true);setTimeout(onClose,400);}
  };
  if (saved) return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 16
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 72,
      height: 72,
      borderRadius: '50%',
      background: '#34C75920',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    className: "pop-anim"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 36,
    color: "#34C759",
    strokeWidth: 3
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)'
    }
  }, "Trip Saved!"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)'
    }
  }, form.miles, " miles \xB7 ", fmt$(ded), " deduction"));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      paddingBottom: 100
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4
    }
  }, [1, 2, 3].map(s => /*#__PURE__*/React.createElement("div", {
    key: s,
    style: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      background: s <= step ? accent : '#E5E5EA',
      transition: 'background 0.3s'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      marginTop: 6
    }
  }, ['Route', 'Details', 'Review'].map((l, i) => /*#__PURE__*/React.createElement("span", {
    key: l,
    style: {
      fontSize: 10,
      color: i + 1 <= step ? accent : '#8E8E93',
      fontWeight: i + 1 === step ? 700 : 400
    }
  }, l)))), step === 1 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '20px 16px 0'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 4
    }
  }, "Where did you go?"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 20
    }
  }, "Enter your start and end locations"), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px',
      borderBottom: '0.5px solid #F0F0F5'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 28,
      height: 28,
      borderRadius: '50%',
      background: '#34C75920',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginRight: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: '#34C759'
    }
  })), /*#__PURE__*/React.createElement("input", {
    value: form.from,
    onChange: e => set('from', e.target.value),
    placeholder: "Start location",
    style: {
      flex: 1,
      padding: '14px 0',
      border: 'none',
      outline: 'none',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => handleGPS('from'),
    disabled: gpsLoading && gpsField === 'from',
    style: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: '8px',
      color: accent,
      fontSize: 11,
      fontWeight: 700,
      flexShrink: 0,
      outline: 'none'
    }
  }, gpsLoading && gpsField === 'from' ? '…' : '📍 Now')), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 24,
      display: 'flex',
      alignItems: 'center',
      paddingLeft: 29
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 2,
      flex: 1,
      background: 'repeating-linear-gradient(to bottom, #C7C7CC 0, #C7C7CC 4px, transparent 4px, transparent 8px)',
      maxWidth: 2,
      height: 20
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 28,
      height: 28,
      borderRadius: '50%',
      background: '#FF3B3020',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginRight: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "map",
    size: 14,
    color: "#FF3B30"
  })), /*#__PURE__*/React.createElement("input", {
    value: form.to,
    onChange: e => set('to', e.target.value),
    placeholder: "End location",
    style: {
      flex: 1,
      padding: '14px 0',
      border: 'none',
      outline: 'none',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => handleGPS('to'),
    disabled: gpsLoading && gpsField === 'to',
    style: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: '8px',
      color: accent,
      fontSize: 11,
      fontWeight: 700,
      flexShrink: 0,
      outline: 'none'
    }
  }, gpsLoading && gpsField === 'to' ? '…' : '📍 Now'))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '14px 16px',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 8
    }
  }, "MILES DRIVEN"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "car",
    size: 18,
    color: accent
  }), /*#__PURE__*/React.createElement("input", {
    value: form.miles,
    onChange: e => set('miles', e.target.value),
    type: "number",
    placeholder: "0.0",
    style: {
      flex: 1,
      border: 'none',
      outline: 'none',
      fontSize: 22,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      fontFamily: 'Inter, sans-serif',
      background: 'none'
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 16,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500
    }
  }, "mi")), ded > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: 12,
      color: '#34C759',
      fontWeight: 600
    }
  }, "\u2248 ", fmt$(ded), " deductible")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setStep(2),
    disabled: !form.from || !form.to || !form.miles,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: !form.from || !form.to || !form.miles ? '#C7C7CC' : accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: !form.from || !form.to || !form.miles ? 'not-allowed' : 'pointer',
      outline: 'none',
      transition: 'all 0.15s'
    }
  }, "Continue")), step === 2 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '20px 16px 0'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 4
    }
  }, "Trip Details"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 20
    }
  }, "Categorize and describe your trip"), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '14px 16px',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 10
    }
  }, "CATEGORY"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6
    }
  }, Object.keys(IRS_RATES).map(cat => {
    const c = CAT_COLORS[cat];
    const rate = rateFor(cat, form.date);
    const sel = form.category === cat;
    return /*#__PURE__*/React.createElement("button", {
      key: cat,
      onClick: () => set('category', cat),
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        borderRadius: 10,
        border: `1.5px solid ${sel ? c.bg : '#F0F0F5'}`,
        background: sel ? c.light : 'white',
        cursor: 'pointer',
        outline: 'none',
        transition: 'all 0.15s'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 28,
        height: 28,
        borderRadius: 8,
        background: c.light,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "tag",
      size: 13,
      color: c.text
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontSize: 14,
        fontWeight: 600,
        color: 'var(--ink, #1a1a1a)',
        textAlign: 'left'
      }
    }, cat), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        color: 'var(--muted, #8E8E93)'
      }
    }, rate > 0 ? `$${rate}/mi` : 'No deduction'), sel && /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 16,
      color: c.bg,
      strokeWidth: 2.5
    }));
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px',
      borderBottom: '0.5px solid #F0F0F5'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 4
    }
  }, "PURPOSE ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: '#FF3B30'
    }
  }, "*")), /*#__PURE__*/React.createElement("input", {
    value: form.purpose,
    onChange: e => set('purpose', e.target.value),
    placeholder: "e.g. Q2 inventory review with Dr. Patel",
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      color: 'var(--muted, #8E8E93)',
      marginTop: 4
    }
  }, "IRS requires WHO + WHY (min 10 chars)")), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px',
      borderBottom: '0.5px solid #F0F0F5',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500
    }
  }, "DATE"), /*#__PURE__*/React.createElement("input", {
    value: form.date,
    onChange: e => set('date', e.target.value),
    type: "date",
    style: {
      border: 'none',
      outline: 'none',
      fontSize: 15,
      fontWeight: 500,
      fontFamily: 'Inter, sans-serif',
      color: accent,
      background: 'none'
    }
  })), form.category === 'Business' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 8
    }
  }, "BUSINESS ENTITY"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      flexWrap: 'wrap'
    }
  }, Object.entries(BUSINESS_INFO).map(([key, info]) => {
    const sel = form.entity === key;
    return /*#__PURE__*/React.createElement("button", {
      key: key,
      onClick: () => set('entity', sel ? '' : key),
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '7px 12px',
        borderRadius: 20,
        border: `1.5px solid ${sel ? info.color : '#E5E5EA'}`,
        background: sel ? info.light : 'white',
        color: sel ? info.color : '#3a3a3c',
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer',
        outline: 'none',
        fontFamily: 'inherit'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: info.color
      }
    }), key, sel && /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 12,
      color: info.color,
      strokeWidth: 3
    }));
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const v = window.prompt('Other business name:');
      if (v) set('entity', v);
    },
    style: {
      padding: '7px 12px',
      borderRadius: 20,
      border: '1.5px dashed #C7C7CC',
      background: 'var(--card, white)',
      color: 'var(--muted, #8E8E93)',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "+ Other")), form.entity && !BUSINESS_INFO[form.entity] && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: 12,
      color: 'var(--ink-secondary, #3a3a3c)'
    }
  }, "Custom: ", /*#__PURE__*/React.createElement("b", null, form.entity), /*#__PURE__*/React.createElement("button", {
    onClick: () => set('entity', ''),
    style: {
      marginLeft: 8,
      background: 'none',
      border: 'none',
      color: '#FF3B30',
      cursor: 'pointer',
      fontSize: 12
    }
  }, "clear")))), showAI && /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'linear-gradient(135deg, #5856D610 0%, #007AFF10 100%)',
      border: '1.5px solid #5856D640',
      borderRadius: 14,
      padding: '12px 14px',
      marginBottom: 12
    },
    className: "pop-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 22,
      height: 22,
      borderRadius: 6,
      background: '#5856D6',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'white',
      fontSize: 11,
      fontWeight: 800
    }
  }, "AI")), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: '#5856D6'
    }
  }, "Smart Suggestion"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      color: 'var(--muted, #8E8E93)',
      marginLeft: 'auto'
    }
  }, suggestion.confidence, "% match")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 8
    }
  }, suggestion.category && suggestion.category !== form.category && /*#__PURE__*/React.createElement(React.Fragment, null, "Try category ", /*#__PURE__*/React.createElement("b", null, suggestion.category), ". "), suggestion.business && suggestion.business !== form.entity && /*#__PURE__*/React.createElement(React.Fragment, null, "Likely ", /*#__PURE__*/React.createElement("b", null, suggestion.business), ". ")), suggestion.reasons.map((r, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      fontSize: 11,
      color: '#5856D6',
      marginBottom: 2
    }
  }, "\xB7 ", r)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (suggestion.category) set('category', suggestion.category);
      if (suggestion.business) set('entity', suggestion.business);
      setAiDismissed(true);
    },
    style: {
      flex: 1,
      padding: '8px',
      borderRadius: 8,
      border: 'none',
      background: '#5856D6',
      color: 'white',
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Apply"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setAiDismissed(true),
    style: {
      padding: '8px 14px',
      borderRadius: 8,
      border: '1px solid #C7C7CC',
      background: 'var(--card, white)',
      color: 'var(--ink-secondary, #3a3a3c)',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Dismiss"))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '12px 16px',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 8
    }
  }, "RECEIPT / PHOTO"),React.createElement("label",{style:{display:"block",fontSize:13,color:"var(--muted)",marginBottom:10}},"Trip notes",React.createElement("textarea",{value:form.notes,onChange:e=>set("notes",e.target.value),placeholder:"Optional notes",style:{width:"100%",padding:10,borderRadius:10,border:"1px solid var(--border)",marginTop:6,background:"var(--card)",color:"var(--ink)"}})), form.photo ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10
    }
  }, form.photo.type?.startsWith('image/') ? /*#__PURE__*/React.createElement("img", {
    src: form.photo.dataUrl,
    style: {
      width: 50,
      height: 50,
      objectFit: 'cover',
      borderRadius: 8
    }
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      width: 50,
      height: 50,
      borderRadius: 8,
      background: 'var(--surface, #F2F2F7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "report",
    size: 22,
    color: "#8E8E93"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, form.photo.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#34C759'
    }
  }, "\u2713 Attached")), /*#__PURE__*/React.createElement("button", {
    onClick: () => set('photo', null),
    style: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 6
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "trash",
    size: 16,
    color: "#FF3B30"
  }))) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: "image/*,.pdf",
    onChange: handlePhoto,
    style: {
      display: 'none'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => fileRef.current?.click(),
    style: {
      flex: 1,
      padding: '12px',
      borderRadius: 10,
      border: '1.5px dashed #C7C7CC',
      background: 'var(--card, white)',
      cursor: 'pointer',
      outline: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      color: accent,
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "plus",
    size: 14,
    color: accent
  }), " Camera / Photo"), /*#__PURE__*/React.createElement("button", {
    onClick: () => fileRef.current?.click(),
    style: {
      flex: 1,
      padding: '12px',
      borderRadius: 10,
      border: '1.5px dashed #C7C7CC',
      background: 'var(--card, white)',
      cursor: 'pointer',
      outline: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      color: accent,
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "report",
    size: 14,
    color: accent
  }), " Receipt"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setStep(1),
    style: {
      flex: 1,
      padding: '16px',
      borderRadius: 14,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--ink, #1a1a1a)',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Back"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setStep(3),
    style: {
      flex: 2,
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: accent,
      color: 'white',
      fontSize: 15,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Review Trip"))), step === 3 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '20px 16px 0'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 4
    }
  }, "Review & Save"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 16
    }
  }, "Confirm your trip details"), prefs.irsAutoCheck && form.category !== 'Personal' && (() => {
    const errs = irs.issues.filter(i => i.level === 'error');
    const warns = irs.issues.filter(i => i.level === 'warn');
    const passed = irs.compliant && warns.length === 0;
    const hasErrors = errs.length > 0;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: passed ? '#E8F8EE' : hasErrors ? '#FFF0EE' : '#FFF8E6',
        border: `1.5px solid ${passed ? '#34C75940' : hasErrors ? '#FF3B3040' : '#FF950040'}`,
        borderRadius: 14,
        padding: '12px 14px',
        marginBottom: 14
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: errs.length || warns.length ? 8 : 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: passed ? 'check' : 'alert',
      size: 16,
      color: passed ? '#34C759' : hasErrors ? '#FF3B30' : '#FF9500',
      strokeWidth: 2.5
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 700,
        color: passed ? '#0A8043' : hasErrors ? '#C5281C' : '#A35F00'
      }
    }, passed ? 'IRS-Ready ✓' : hasErrors ? 'IRS Issues — Fix Required' : 'IRS Warnings')), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: passed ? '#0A8043' : hasErrors ? '#C5281C' : '#A35F00'
      }
    }, "Score: ", irs.score, "/100")), errs.map((e, i) => /*#__PURE__*/React.createElement("div", {
      key: 'e' + i,
      style: {
        fontSize: 12,
        color: '#C5281C',
        marginBottom: 2
      }
    }, "\xB7 ", e.msg)), warns.map((w, i) => /*#__PURE__*/React.createElement("div", {
      key: 'w' + i,
      style: {
        fontSize: 12,
        color: '#A35F00',
        marginBottom: 2
      }
    }, "\xB7 ", w.msg)), passed && irs.wins.length > 0 && /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#0A8043',
        marginTop: 4
      }
    }, irs.wins.join(' · ')));
  })(), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px',
      background: `linear-gradient(135deg, ${accent}10 0%, ${accent}05 100%)`
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 10,
      height: 10,
      borderRadius: '50%',
      background: '#34C759'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 1.5,
      height: 24,
      background: 'var(--border, #E5E5EA)',
      margin: '4px 0'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 10,
      height: 10,
      borderRadius: '50%',
      background: '#FF3B30'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 20
    }
  }, form.from), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)'
    }
  }, form.to)))), [['Miles', `${form.miles} mi`], ['Category', form.category], ['Est. Deduction', ded > 0 ? fmt$(ded) : 'None'], ['Purpose', form.purpose || '—'], ['Date', form.date], form.entity ? ['Entity', form.entity] : null].filter(Boolean).map(([k, v]) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      padding: '11px 16px',
      borderTop: '0.5px solid #F0F0F5',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      color: 'var(--muted, #8E8E93)'
    }
  }, k), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: k === 'Est. Deduction' && ded > 0 ? '#34C759' : '#1a1a1a'
    }
  }, v)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setStep(2),
    style: {
      flex: 1,
      padding: '16px',
      borderRadius: 14,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--ink, #1a1a1a)',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Edit"), /*#__PURE__*/React.createElement("button", {
    onClick: handleSave,
    disabled: prefs.irsAutoCheck && !irs.compliant && form.category !== 'Personal',
    style: {
      flex: 2,
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: prefs.irsAutoCheck && !irs.compliant && form.category !== 'Personal' ? '#C7C7CC' : '#34C759',
      color: 'white',
      fontSize: 15,
      fontWeight: 700,
      cursor: prefs.irsAutoCheck && !irs.compliant && form.category !== 'Personal' ? 'not-allowed' : 'pointer',
      outline: 'none',
      boxShadow: prefs.irsAutoCheck && !irs.compliant && form.category !== 'Personal' ? 'none' : '0 4px 14px rgba(52,199,89,0.4)'
    }
  }, "Save Trip \u2713"))));
}
export { AddTripScreen };
