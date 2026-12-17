import { useRef, useEffect, useState, CAT_COLORS, BUSINESS_INFO, Icon, fmtDate, fmtMi, fmt$, CatPill } from './shared.js';
import {RouteTrace} from "./tracking.jsx";
import React from "react";
import { deduction, rateFor } from './domain.js';

function TripRouteMap({coords,segments}) {
  if(Array.isArray(segments)&&segments.length)return React.createElement(RouteTrace,{segments});
  // Legacy flattened points cannot establish continuous recording across GPS gaps.
  return React.createElement('div',{className:'gps-notice warning',role:'status'},'Legacy GPS points are saved, but route continuity is unknown. No connecting line is shown.');
}

function TripDetail({
  trip,
  accent,
  onClose,
  onDelete,
  onUpdate
}) {
  const [editing, setEditing] = useState(false);
  const [buf, setBuf] = useState({
    ...trip
  });
  const [saved, setSaved] = useState(false);
  const set = (k, v) => setBuf(b => ({
    ...b,
    [k]: v
  }));
  const saveEdit = () => {
    if(trip.tracked&&Math.abs(Number(buf.miles)-Number(trip.miles))>.0001&&!buf.adjustmentReason?.trim()){alert('Please enter a mileage adjustment reason.');return;}
    const updated = {
      ...buf,
      miles: parseFloat(buf.miles) || 0
    };
    if(onUpdate(updated)===false)return;
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setEditing(false);
    }, 800);
  };
  const display = editing ? buf : trip;
  const c = CAT_COLORS[display.category] || CAT_COLORS['Personal'];
  const ded = deduction(parseFloat(display.miles) || 0, display.category, display.date);
  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    outline: 'none',
    border: `1.5px solid ${accent}40`,
    background: 'var(--surface, #F9F9FB)',
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--ink, #1a1a1a)',
    boxSizing: 'border-box'
  };
  const labelStyle = {
    fontSize: 11,
    fontWeight: 700,
    color: 'var(--muted, #8E8E93)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 5
  };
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
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bg}BB 100%)`,
      padding: '52px 20px 20px',
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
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
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      outline: 'none'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 16,
    color: "white",
    strokeWidth: 2.5
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (editing) saveEdit();else {
        setBuf({
          ...trip
        });
        setEditing(true);
      }
    },
    style: {
      position: 'absolute',
      top: 14,
      right: 16,
      background: editing ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)',
      border: 'none',
      borderRadius: 20,
      cursor: 'pointer',
      outline: 'none',
      padding: '6px 14px',
      fontSize: 13,
      fontWeight: 700,
      color: editing ? c.bg : 'white'
    }
  }, saved ? '✓ Saved' : editing ? 'Save' : 'Edit'), editing && /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditing(false),
    style: {
      position: 'absolute',
      top: 14,
      right: 80,
      background: 'rgba(255,255,255,0.2)',
      border: 'none',
      borderRadius: 20,
      cursor: 'pointer',
      outline: 'none',
      padding: '6px 12px',
      fontSize: 13,
      fontWeight: 600,
      color: 'white'
    }
  }, "Cancel"), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.75)',
      fontSize: 12,
      marginBottom: 4
    }
  }, fmtDate(display.date)), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'white',
      fontSize: 30,
      fontWeight: 800,
      lineHeight: 1.1,
      marginBottom: 2
    }
  }, fmtMi(parseFloat(display.miles) || 0)), ded > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.85)',
      fontSize: 15,
      fontWeight: 600,
      marginBottom: 6
    }
  }, fmt$(ded), " deductible"), /*#__PURE__*/React.createElement(CatPill, {
    cat: display.category
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '20px 16px',
      paddingBottom: 100
    }
  }, !editing ? /*#__PURE__*/React.createElement(React.Fragment, null, trip.photo?.dataUrl&&/^data:image\/(png|jpeg|webp);base64,/.test(trip.photo.dataUrl)&&React.createElement("img",{src:trip.photo.dataUrl,alt:"Trip attachment",style:{width:"100%",maxHeight:240,objectFit:"contain",borderRadius:12,marginBottom:12}}), (trip.routeSegments?.length || trip.coords?.length > 1) && /*#__PURE__*/React.createElement(TripRouteMap, {
    coords: trip.coords,segments:trip.routeSegments,
    accent: accent
  }), (trip.from || trip.to) && /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      borderRadius: 14,
      padding: 14,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 14,
      alignItems: 'flex-start'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: 2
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
      width: 2,
      height: 26,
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
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 20,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, trip.from || '—'), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }
  }, trip.to || '—')))), [['Purpose', trip.purpose], ['IRS Rate', `$${rateFor(trip.category, trip.date)}/mile`], trip.entity ? ['Entity/Client', trip.entity] : null, trip.notes ? ['Notes', trip.notes] : null, ['Tax Year', new Date(trip.date).getFullYear() || '2026']].filter(Boolean).map(([k, v]) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      padding: '12px 0',
      borderBottom: '0.5px solid var(--border, #F0F0F5)'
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
      color: 'var(--ink, #1a1a1a)',
      maxWidth: '60%',
      textAlign: 'right'
    }
  }, v))), /*#__PURE__*/React.createElement("button", {
    onClick: () => onDelete(trip.id),
    style: {
      width: '100%',
      marginTop: 24,
      padding: '14px',
      borderRadius: 12,
      background: '#FFF0EE',
      border: 'none',
      color: '#FF3B30',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Delete Trip")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "Miles"), trip.tracked&&React.createElement("input",{"aria-label":"Mileage adjustment reason",placeholder:"Mileage adjustment reason",style:{...inputStyle,marginBottom:8},value:buf.adjustmentReason||"",onChange:e=>set("adjustmentReason",e.target.value)}), /*#__PURE__*/React.createElement("input", {
    style: inputStyle,
    type: "number",
    step: "0.1",
    value: buf.miles,
    onChange: e => set('miles', e.target.value)
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "Date"), /*#__PURE__*/React.createElement("input", {
    style: inputStyle,
    type: "date",
    value: buf.date,
    onChange: e => set('date', e.target.value)
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "From"), /*#__PURE__*/React.createElement("input", {
    style: inputStyle,
    type: "text",
    value: buf.from,
    onChange: e => set('from', e.target.value),
    placeholder: "Starting location"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "To"), /*#__PURE__*/React.createElement("input", {
    style: inputStyle,
    type: "text",
    value: buf.to,
    onChange: e => set('to', e.target.value),
    placeholder: "Destination"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "Purpose"), /*#__PURE__*/React.createElement("input", {
    style: inputStyle,
    type: "text",
    value: buf.purpose,
    onChange: e => set('purpose', e.target.value),
    placeholder: "Trip purpose"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "Category"),React.createElement("select",{"aria-label":"Category",value:buf.category,style:inputStyle,onChange:e=>set('category',e.target.value)},Object.keys(CAT_COLORS).map(cat=>React.createElement("option",{key:cat},cat)))), React.createElement("div",null,React.createElement("div",{style:labelStyle},"Business entity"),React.createElement("select",{"aria-label":"Business entity",value:buf.entity||'',style:inputStyle,onChange:e=>set('entity',e.target.value)},React.createElement("option",{value:''},"None"),[...new Set([...Object.keys(BUSINESS_INFO),buf.entity].filter(Boolean))].map(k=>React.createElement("option",{key:k,value:k},BUSINESS_INFO[k]?.full||k)))), React.createElement("div",null,React.createElement("label",{style:labelStyle},"Photo attachment",React.createElement("input",{type:"file",accept:"image/png,image/jpeg,image/webp","aria-label":"Photo attachment",style:inputStyle,onChange:e=>{const f=e.target.files?.[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>1000000){alert('Use JPG, PNG or WebP under 1 MB.');return}const r=new FileReader();r.onload=()=>set('photo',{name:f.name,type:f.type,dataUrl:r.result});r.readAsDataURL(f);}})),buf.photo&&React.createElement("button",{className:"quiet",onClick:()=>set('photo',null)},"Remove attachment")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: labelStyle
  }, "Notes"), /*#__PURE__*/React.createElement("textarea", {
    style: {
      ...inputStyle,
      minHeight: 80,
      resize: 'vertical',
      fontFamily: 'inherit',
      lineHeight: 1.5
    },
    value: buf.notes || '',
    onChange: e => set('notes', e.target.value),
    placeholder: "Add any notes about this trip\u2026"
  }))), /*#__PURE__*/React.createElement("button", {
    onClick: saveEdit,
    style: {
      width: '100%',
      marginTop: 20,
      padding: '15px',
      borderRadius: 14,
      background: accent,
      border: 'none',
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, saved ? '✓ Saved!' : 'Save Changes'), /*#__PURE__*/React.createElement("button", {
    onClick: () => onDelete(trip.id),
    style: {
      width: '100%',
      marginTop: 10,
      padding: '14px',
      borderRadius: 12,
      background: '#FFF0EE',
      border: 'none',
      color: '#FF3B30',
      fontSize: 15,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none'
    }
  }, "Delete Trip"))));
}
export { TripRouteMap, TripDetail };
