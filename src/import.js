import { useState, useRef, Icon, CAT_COLORS, CatPill, shortAddr, fmtMi } from './shared.js';
import { parseTrips } from './importCsv.js';
import { rateFor, IRS_RATES } from './domain.js';
import React from "react";

function ImportScreen({
  accent,
  onSave,
  onClose
}) {
  const [phase, setPhase] = useState('upload'); // upload | parsing | review | done
  const [fileInfo, setFileInfo] = useState(null);
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState([]);
  const [current, setCurrent] = useState(0);
  const [approved, setApproved] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [editBuf, setEditBuf] = useState(null);
  const [parseError, setParseError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef();
  const SOURCE_TYPES = [
    {id:'stride',label:'Stride',icon:'car',color:'#FF9500'},
    {id:'csv',label:'CSV / Sheets',icon:'report',color:accent},
    {id:'claude',label:'Claude paste',icon:'edit',color:'#5856D6'},
    {id:'other',label:'MileIQ / other',icon:'list',color:'#8E8E93'}
  ];
  const [sourceHint, setSourceHint] = useState('stride');
  const readFile = async file => {
    setParseError(''); setFileInfo(null); setRawText('');
    if(file.size>2000000)return setParseError('CSV/TSV must be under 2 MB.');
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) return setParseError('Choose a CSV or TSV file. PDF and images are not supported.');
    try { setRawText(await file.text()); setFileInfo({name:file.name,size:(file.size/1024).toFixed(1)+'KB'}); }
    catch {setParseError('Could not read file.');}
  };
  const handleDrop = e => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  };
  const parseCsv = () => {
    setParseError('');
    try {setParsed(parseTrips(rawText));setCurrent(0);setApproved([]);setSkipped(0);setPhase('review');}
    catch(err){setParseError(err.message);setPhase('upload');}
  };
  const trip = parsed[current];
  const ded = trip ? trip.miles * (rateFor(trip.category, trip.date) || 0) : 0;
  const approve = () => {
    const t = editMode ? editBuf : trip;
    // Persist immediately so leaving via tab bar still keeps imports
    if (!onSave([t])) return;
    setApproved(a => [...a, t]);
    setEditMode(false);
    if (current + 1 >= parsed.length) {
      setPhase('done');
    } else {
      setCurrent(c => c + 1);
    }
  };
  const skip = () => {
    setSkipped(s => s + 1);
    setEditMode(false);
    if (current + 1 >= parsed.length) {
      setPhase('done');
    } else {
      setCurrent(c => c + 1);
    }
  };
  const approveAll = () => {
    const rest = [];
    for (let i = current; i < parsed.length; i++) {
      rest.push(i === current && editMode && editBuf ? editBuf : parsed[i]);
    }
    if (!onSave(rest)) return;
    setApproved(a => [...a, ...rest]);
    setEditMode(false);
    setPhase('done');
  };
  const startEdit = () => {
    setEditBuf({
      ...trip
    });
    setEditMode(true);
  };
  const setEB = (k, v) => setEditBuf(b => ({
    ...b,
    [k]: v
  }));
  const finish = () => {
    onClose();
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      paddingBottom: 100
    },
    className: "screen-anim"
  }, phase === 'upload' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 4
    }
  }, "Import Trips"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      marginBottom: 20,
      lineHeight: 1.5
    }
  }, "Bring trips from Stride, Sheets, Claude, or another mileage CSV. Existing vault trips stay on this device — imports only add new rows after you approve them."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 12,
      flexWrap: 'wrap'
    }
  }, SOURCE_TYPES.map(s => /*#__PURE__*/React.createElement("button", {
    key: s.id,
    type: "button",
    onClick: e => {
      e.stopPropagation();
      setSourceHint(s.id);
      setParseError('');
    },
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      padding: '8px 12px',
      borderRadius: 20,
      border: sourceHint === s.id ? `1.5px solid ${s.color}` : '1.5px solid transparent',
      background: sourceHint === s.id ? `${s.color}18` : 'var(--card, white)',
      boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
      fontSize: 12,
      fontWeight: 700,
      color: sourceHint === s.id ? s.color : 'var(--ink-secondary, #3a3a3c)',
      cursor: 'pointer',
      outline: 'none'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: s.icon,
    size: 13,
    color: s.color
  }), s.label))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      border: '1px solid var(--border, #E5E5EA)',
      borderRadius: 12,
      padding: '12px 14px',
      fontSize: 12,
      color: 'var(--ink-secondary, #3a3a3c)',
      lineHeight: 1.55,
      marginBottom: 14
    }
  }, sourceHint === 'stride' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("b", null, "From Stride:"), " Taxes \u2192 Get My Report \u2192 email the ", /*#__PURE__*/React.createElement("b", null, "Mileage"), " CSV (not Expenses). Distance may include \"mi\"; Job Category maps to Business/Personal. Unclassified rows default to Personal until you review them. Addresses are often missing \u2014 we keep miles and job.") : sourceHint === 'claude' ? "Paste a CSV table from Claude/ChatGPT (markdown fences OK). Headers: Date, Miles, Category, From, To, Purpose." : "CSV/TSV with Date (YYYY-MM-DD), Miles, Category. From/To optional."), /*#__PURE__*/React.createElement("div", {
    onDragOver: e => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: handleDrop,
    onClick: () => fileRef.current.click(),
    style: {
      border: `2px dashed ${dragging ? accent : '#C7C7CC'}`,
      borderRadius: 18,
      padding: '28px 20px',
      textAlign: 'center',
      background: dragging ? `${accent}08` : 'white',
      cursor: 'pointer',
      transition: 'all 0.2s',
      marginBottom: 14,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, /*#__PURE__*/React.createElement("input", {
    ref: fileRef,
    type: "file",
    style: {
      display: 'none'
    },
    accept: ".csv,.tsv,.txt",
    onChange: e => {
      if (e.target.files[0]) readFile(e.target.files[0]);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 52,
      height: 52,
      borderRadius: 14,
      background: `${accent}15`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto 12px'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    size: 24,
    color: accent
  })), fileInfo ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)'
    }
  }, fileInfo.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginTop: 4
    }
  }, fileInfo.size, " \xB7 Ready to parse")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)'
    }
  }, "Drop file here or tap to browse"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginTop: 6
    }
  }, "CSV or TSV only"))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '10px 14px 0',
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5
    }
  }, "Or paste CSV / TSV"), /*#__PURE__*/React.createElement("textarea", {
    value: rawText,
    onChange: e => setRawText(e.target.value),
    placeholder: sourceHint === 'stride' ? "Date,Distance,Job Category,Record Type,Notes\n2026-01-15,12.3 mi,Delivery,Automatic,Pharmacy run" : "Date,Miles,Category,From,To,Purpose",
    style: {
      width: '100%',
      padding: '10px 14px 14px',
      border: 'none',
      outline: 'none',
      fontSize: 13,
      fontFamily: 'Inter,sans-serif',
      color: 'var(--ink, #1a1a1a)',
      background: 'none',
      resize: 'none',
      minHeight: 90,
      lineHeight: 1.5
    }
  })), parseError && /*#__PURE__*/React.createElement("div", {
    style: {
      background: '#FFF0EE',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 12,
      color: '#FF3B30',
      marginBottom: 14
    }
  }, parseError), /*#__PURE__*/React.createElement("button", {
    onClick: parseCsv,
    disabled: !rawText && !fileInfo,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: !rawText && !fileInfo ? '#C7C7CC' : accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: !rawText && !fileInfo ? 'not-allowed' : 'pointer',
      outline: 'none',
      boxShadow: !rawText && !fileInfo ? 'none' : `0 4px 16px ${accent}44`
    }
  }, sourceHint === 'stride' ? 'Import Stride mileage \u2192' : 'Parse & Import Trips \u2192')), phase === 'parsing' && /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      padding: 32,
      textAlign: 'center'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 64,
      height: 64,
      borderRadius: 18,
      background: `${accent}15`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
      animation: 'spin 1.2s linear infinite'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "map",
    size: 28,
    color: accent
  })), /*#__PURE__*/React.createElement("style", null, `@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 8
    }
  }, "Reading spreadsheet data"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      lineHeight: 1.6,
      maxWidth: 260
    }
  }, "Extracting trip details, dates, distances, and categories from your data"), fileInfo && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 20,
      background: 'var(--card, white)',
      borderRadius: 10,
      padding: '10px 16px',
      fontSize: 12,
      color: 'var(--ink-secondary, #3a3a3c)',
      fontWeight: 600,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, "\uD83D\uDCC4 ", fileInfo.name)), phase === 'review' && trip && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)'
    }
  }, "Review Trips"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)'
    }
  }, current + 1, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 400,
      color: 'var(--muted, #8E8E93)'
    }
  }, "of ", parsed.length))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '4px 10px',
      background: '#E8FBF0',
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 700,
      color: '#34C759'
    }
  }, approved.length, " approved"), skipped > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '4px 10px',
      background: 'var(--surface, #F2F2F7)',
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)'
    }
  }, skipped, " skipped"))), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 4,
      background: 'var(--border, #E5E5EA)',
      borderRadius: 2,
      marginBottom: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      width: `${current / parsed.length * 100}%`,
      background: accent,
      borderRadius: 2,
      transition: 'width 0.4s ease'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 18,
      overflow: 'hidden',
      boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, ${CAT_COLORS[editMode ? editBuf.category : trip.category].bg} 0%, ${CAT_COLORS[editMode ? editBuf.category : trip.category].bg}AA 100%)`,
      padding: '14px 16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(CatPill, {
    cat: editMode ? editBuf.category : trip.category
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'rgba(255,255,255,0.9)',
      fontSize: 13,
      fontWeight: 600
    }
  }, editMode ? editBuf.date : trip.date)), !editMode ?
  /*#__PURE__*/
  /* View mode */
  React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px',
      borderBottom: '0.5px solid #F0F0F5'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      alignItems: 'flex-start'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: 3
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
      height: 20,
      background: 'var(--border, #E5E5EA)',
      margin: '3px 0'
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
      flex: 1, minWidth: 0, overflowWrap: 'anywhere'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 16
    }
  }, trip.from || '—'), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)'
    }
  }, trip.to || '—')))), [['Miles', fmtMi(Number(trip.miles))], ['Est. Deduction', ded > 0 ? `$${ded.toFixed(2)}` : 'None (Personal)'], ['Purpose', trip.purpose || '—'], trip.entity ? ['Entity', trip.entity] : null].filter(Boolean).map(([k, v]) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      padding: '10px 16px',
      borderBottom: '0.5px solid #F0F0F5',
      display: 'flex',
      justifyContent: 'space-between'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)'
    }
  }, k), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: k === 'Est. Deduction' && ded > 0 ? '#34C759' : 'var(--ink, #1a1a1a)',
      maxWidth: '65%', textAlign: 'right', overflowWrap: 'anywhere'
    }
  }, v))), /*#__PURE__*/React.createElement("button", {
    onClick: startEdit,
    style: {
      padding: '11px 16px',
      width: '100%',
      background: 'none',
      border: 'none',
      color: accent,
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "edit",
    size: 14,
    color: accent
  }), " Edit this trip")) :
  /*#__PURE__*/
  /* Edit mode */
  React.createElement("div", {
    style: {
      padding: '14px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 12
    }
  }, "Edit Trip Details"), [['from', 'Start Location', 'text'], ['to', 'End Location', 'text'], ['miles', 'Miles', 'number'], ['date', 'Date', 'date'], ['purpose', 'Purpose', 'text'], ['entity', 'Entity / Client', 'text']].map(([k, label, type]) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 3
    }
  }, label), /*#__PURE__*/React.createElement("input", {
    value: editBuf[k],
    onChange: e => setEB(k, e.target.value),
    type: type,
    style: {
      width: '100%',
      padding: '9px 12px',
      borderRadius: 8,
      border: '1.5px solid #E5E5EA',
      fontSize: 14,
      fontFamily: 'Inter,sans-serif',
      outline: 'none',
      color: 'var(--ink, #1a1a1a)',
      background: 'var(--card, white)'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      fontWeight: 500,
      marginBottom: 6
    }
  }, "Category"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 6
    }
  }, Object.keys(IRS_RATES).map(cat => /*#__PURE__*/React.createElement("button", {
    key: cat,
    onClick: () => setEB('category', cat),
    style: {
      padding: '5px 12px',
      borderRadius: 20,
      border: 'none',
      background: editBuf.category === cat ? CAT_COLORS[cat].bg : 'var(--surface, #F2F2F7)',
      color: editBuf.category === cat ? 'white' : 'var(--ink-secondary, #3a3a3c)',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, cat)))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditMode(false),
    style: {
      width: '100%',
      padding: '10px',
      borderRadius: 10,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--ink-secondary, #3a3a3c)',
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      marginTop: 4
    }
  }, "Done Editing"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: skip,
    style: {
      flex: 1,
      padding: '16px',
      borderRadius: 14,
      border: '1.5px solid #E5E5EA',
      background: 'var(--card, white)',
      color: 'var(--muted, #8E8E93)',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Skip"), /*#__PURE__*/React.createElement("button", {
    onClick: approve,
    style: {
      flex: 2,
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: '#34C759',
      color: 'white',
      fontSize: 15,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      boxShadow: '0 4px 14px rgba(52,199,89,0.4)'
    }
  }, "\u2713 Add to Vault")), parsed.length > current + 1 && /*#__PURE__*/React.createElement("button", {
    onClick: approveAll,
    style: {
      width: '100%',
      marginTop: 10,
      padding: '12px',
      borderRadius: 12,
      border: `1.5px solid ${accent}`,
      background: 'none',
      color: accent,
      fontSize: 14,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Approve all remaining (", parsed.length - current, ")"), parsed.length > current + 1 && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 8
    }
  }, "Coming up"), parsed.slice(current + 1, current + 3).map((t, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '9px 12px',
      background: 'var(--card, white)',
      borderRadius: 10,
      marginBottom: 6,
      opacity: 0.6 + (i === 0 ? 0.2 : 0),
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
    }
  }, /*#__PURE__*/React.createElement(CatPill, {
    cat: t.category,
    small: true
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: 'var(--ink-secondary, #3a3a3c)',
      flex: 1,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, t.from ? shortAddr(t.from) : '?', " \u2192 ", t.to ? shortAddr(t.to) : '?'), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)'
    }
  }, fmtMi(Number(t.miles))))))), phase === 'done' && /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '65vh',
      padding: 32,
      textAlign: 'center'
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
      justifyContent: 'center',
      marginBottom: 20
    },
    className: "pop-anim"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 36,
    color: "#34C759",
    strokeWidth: 3
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 8
    }
  }, "Review complete"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      lineHeight: 1.6,
      marginBottom: 28
    }
  }, /*#__PURE__*/React.createElement("strong", {
    style: {
      color: '#34C759'
    }
  }, approved.length, " trips"), " saved to your vault", skipped > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, ", ", skipped, " skipped")), approved.length > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,0.08)',
      marginBottom: 24
    }
  }, approved.slice(0, 4).map((t, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      padding: '10px 14px',
      borderBottom: '0.5px solid #F0F0F5',
      display: 'flex',
      alignItems: 'center',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(CatPill, {
    cat: t.category,
    small: true
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: 'var(--ink, #1a1a1a)',
      flex: 1,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, shortAddr(t.from || '?'), " \u2192 ", shortAddr(t.to || '?')), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)'
    }
  }, t.miles, "mi"))), approved.length > 4 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '9px 14px',
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      textAlign: 'center'
    }
  }, "+", approved.length - 4, " more trips")), /*#__PURE__*/React.createElement("button", {
    onClick: finish,
    style: {
      padding: '16px 40px',
      borderRadius: 14,
      border: 'none',
      background: accent,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      boxShadow: `0 4px 16px ${accent}44`
    }
  }, "View in My Trips \u2192")));
}
export { ImportScreen };
