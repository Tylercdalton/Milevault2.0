import { useState, BUSINESS_INFO, saveBizDB, Icon } from './shared.js';
import React from "react";

function BusinessEntitiesScreen({
  accent,
  onClose,
  onUpdate
}) {
  const BIZ_COLORS = ['#007AFF', '#5856D6', '#FF9500', '#34C759', '#FF3B30', '#FF2D55', '#AF52DE', '#8E8E93'];
  const mkLight = hex => hex + '22';
  const [bizDB, setBizDB] = useState(() => ({
    ...BUSINESS_INFO
  }));
  const [editKey, setEditKey] = useState(null); // null=list view, 'new'=adding, 'KEY'=editing
  const [form, setForm] = useState({
    key: '',
    full: '',
    desc: '',
    color: '#007AFF'
  });
  const [err, setErr] = useState('');
  const openNew = () => {
    setForm({
      key: '',
      full: '',
      desc: '',
      color: BIZ_COLORS[0]
    });
    setErr('');
    setEditKey('new');
  };
  const openEdit = key => {
    const b = bizDB[key] || {};
    setForm({
      key,
      full: b.full || '',
      desc: b.desc || '',
      color: b.color || BIZ_COLORS[0]
    });
    setErr('');
    setEditKey(key);
  };
  const save = () => {
    const k = editKey&&editKey!=='new'?editKey:form.key.trim().toUpperCase().replace(/[^A-Z0-9&]/g,'').slice(0,6);
    const fullName = form.full.trim();
    if (!k) {
      setErr('Short name is required');
      return;
    }
    if (!fullName) {
      setErr('Full business name is required');
      return;
    }
    // If editing and key changed, make sure new key isn't taken by another entity
    if (editKey !== k && Object.hasOwn(bizDB,k)) {
      setErr(`"${k}" is already used by another entity`);
      return;
    }
    const updated = {
      ...bizDB
    };
    // Stable entity key; edit name and color instead.
    updated[k] = {
      full: fullName,
      desc: form.desc.trim(),
      color: form.color,
      light: mkLight(form.color)
    };
    setBizDB(updated);
    saveBizDB(updated);
    onUpdate();
    setEditKey(null);
  };
  const remove = key => {
    if (!window.confirm(`Remove "${key}" — ${bizDB[key].full}?\n\nExisting trips keep their entity label.`)) return;
    const updated = {
      ...bizDB
    };
    delete updated[key];
    setBizDB(updated);
    saveBizDB(updated);
    onUpdate();
  };
  const entries = Object.entries(bizDB);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--card, white)',
      zIndex: 200,
      overflowY: 'auto'
    },
    className: "slide-up-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(160deg, ${accent} 0%, #5856D6 100%)`,
      padding: '52px 20px 20px',
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: editKey ? () => setEditKey(null) : onClose,
    style: {
      position: 'absolute',
      top: 14,
      left: 16,
      width: 32,
      height: 32,
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.25)',
      border: 'none',
      cursor: 'pointer',
      outline: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, editKey ? /*#__PURE__*/React.createElement("svg", {
    width: "16",
    height: "16",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "white",
    strokeWidth: "2.5",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("polyline", {
    points: "15 18 9 12 15 6"
  })) : /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 16,
    color: "white",
    strokeWidth: 2.5
  })), editKey === null && /*#__PURE__*/React.createElement("button", {
    onClick: openNew,
    style: {
      position: 'absolute',
      top: 14,
      right: 16,
      background: 'rgba(255,255,255,0.25)',
      border: 'none',
      borderRadius: 20,
      padding: '7px 16px',
      color: 'white',
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "+ Add"), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'white',
      fontSize: 22,
      fontWeight: 800
    }
  }, editKey === null ? 'Business Entities' : editKey === 'new' ? 'Add Entity' : 'Edit Entity'), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.7)',
      fontSize: 13,
      marginTop: 4
    }
  }, editKey === null ? `${entries.length} entit${entries.length === 1 ? 'y' : 'ies'} configured` : 'Fill in the details below')), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px',
      paddingBottom: 100
    }
  }, editKey === null ? /*#__PURE__*/React.createElement(React.Fragment, null, entries.length === 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '48px 20px',
      color: 'var(--muted, #8E8E93)'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "building",
    size: 40,
    color: "#C7C7CC"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 700,
      color: 'var(--ink-secondary, #3a3a3c)',
      marginTop: 14,
      marginBottom: 6
    }
  }, "No entities yet"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      lineHeight: 1.5
    }
  }, "Add your businesses to categorize and track mileage per entity.")), entries.map(([key, info]) => /*#__PURE__*/React.createElement("div", {
    key: key,
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '14px 16px',
      marginBottom: 10,
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      display: 'flex',
      alignItems: 'center',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 46,
      height: 46,
      borderRadius: 12,
      background: info.light || '#F2F2F7',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 15,
      fontWeight: 900,
      color: info.color,
      letterSpacing: -0.5
    }
  }, key.slice(0, 3))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, info.full), info.desc && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginTop: 1,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, info.desc), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: info.color
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: info.color
    }
  }, key))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => openEdit(key),
    style: {
      padding: '7px 14px',
      borderRadius: 8,
      border: `1.5px solid ${accent}30`,
      background: 'var(--card, white)',
      color: accent,
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Edit"), /*#__PURE__*/React.createElement("button", {
    onClick: () => remove(key),
    style: {
      padding: '7px 14px',
      borderRadius: 8,
      border: '1.5px solid #FF3B3030',
      background: 'var(--card, white)',
      color: '#FF3B30',
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Del")))), /*#__PURE__*/React.createElement("button", {
    onClick: openNew,
    style: {
      width: '100%',
      padding: '15px',
      borderRadius: 14,
      border: `1.5px dashed ${accent}50`,
      background: `${accent}08`,
      color: accent,
      fontSize: 15,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      marginTop: 4
    }
  }, "+ Add New Entity")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '16px',
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 6
    }
  }, "SHORT NAME / ABBREVIATION"), /*#__PURE__*/React.createElement("input", {
    value: form.key,
    onChange: e => {
      setErr('');
      setForm(f => ({
        ...f,
        key: e.target.value.toUpperCase().replace(/[^A-Z0-9&]/g, '').slice(0, 6)
      }));
    },
    placeholder: "e.g. TEJ, DIA, B&B",
    maxLength: 6,
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 28,
      fontWeight: 900,
      color: form.color,
      background: 'none',
      padding: '4px 0',
      fontFamily: 'Inter,sans-serif',
      letterSpacing: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      marginTop: 4
    }
  }, "Up to 6 characters \xB7 used on trip tags")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      overflow: 'hidden',
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px',
      borderBottom: '0.5px solid #F0F0F5'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 6
    }
  }, "FULL BUSINESS NAME *"), /*#__PURE__*/React.createElement("input", {
    value: form.full,
    onChange: e => {
      setErr('');
      setForm(f => ({
        ...f,
        full: e.target.value
      }));
    },
    placeholder: "e.g. TEJ Pharmacy LLC",
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 16,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)',
      background: 'none',
      padding: '4px 0',
      fontFamily: 'Inter,sans-serif'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 6
    }
  }, "DESCRIPTION (optional)"), /*#__PURE__*/React.createElement("input", {
    value: form.desc,
    onChange: e => setForm(f => ({
      ...f,
      desc: e.target.value
    })),
    placeholder: "e.g. Independent retail pharmacy",
    style: {
      width: '100%',
      border: 'none',
      outline: 'none',
      fontSize: 15,
      color: 'var(--ink, #1a1a1a)',
      background: 'none',
      padding: '4px 0',
      fontFamily: 'Inter,sans-serif'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '14px 16px',
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 10
    }
  }, "ENTITY COLOR"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      flexWrap: 'wrap'
    }
  }, BIZ_COLORS.map(c => /*#__PURE__*/React.createElement("div", {
    key: c,
    onClick: () => setForm(f => ({
      ...f,
      color: c
    })),
    style: {
      width: 36,
      height: 36,
      borderRadius: '50%',
      background: c,
      cursor: 'pointer',
      border: `3px solid ${form.color === c ? 'white' : c}`,
      boxShadow: form.color === c ? `0 0 0 3px ${c}` : '0 1px 4px rgba(0,0,0,0.15)',
      transition: 'box-shadow 0.15s, border 0.15s'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '10px 12px',
      background: '#F9F9FB',
      borderRadius: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 32,
      height: 32,
      borderRadius: 8,
      background: mkLight(form.color),
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 900,
      color: form.color
    }
  }, form.key || 'ID')), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: form.color
    }
  }, form.key || 'KEY'), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginLeft: 6
    }
  }, form.full || 'Business Name')))), err && /*#__PURE__*/React.createElement("div", {
    style: {
      color: '#FF3B30',
      fontSize: 13,
      fontWeight: 600,
      marginBottom: 12,
      padding: '10px 14px',
      background: '#FFF0EE',
      borderRadius: 10
    }
  }, err), /*#__PURE__*/React.createElement("button", {
    onClick: save,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: !form.key.trim() || !form.full.trim() ? '#E5E5EA' : accent,
      color: !form.key.trim() || !form.full.trim() ? '#8E8E93' : 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      marginBottom: 10,
      fontFamily: 'inherit'
    }
  }, editKey === 'new' ? 'Add Entity' : 'Save Changes'), /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditKey(null),
    style: {
      width: '100%',
      padding: '14px',
      borderRadius: 14,
      border: 'none',
      background: 'var(--surface, #F2F2F7)',
      color: 'var(--ink-secondary, #3a3a3c)',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "Cancel"))));
}
export { BusinessEntitiesScreen };
