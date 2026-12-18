import { useState, businessOf, BUSINESS_INFO, CAT_COLORS, fmt$, CatPill, Icon, shortAddr, TripRow, fmtMi, fmtDate } from './shared.js';
import { deduction, rateSummary, rateFor, ratePeriodsForYear, formatRate } from './domain.js';
import React from "react";
import {ExportPanel} from "./exportPanel.jsx";
import { exportCsv } from './importCsv.js';

const html = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function IrsRatesByPeriod({ year }) {
  const periods = ratePeriodsForYear(year);
  const header = /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px',
      borderBottom: '0.5px solid var(--border, #F0F0F5)',
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5
    }
  }, "IRS rates by period");
  const body = !periods.length
    ? /*#__PURE__*/React.createElement("div", {
        style: {
          padding: '14px 16px',
          fontSize: 13,
          color: 'var(--muted, #8E8E93)',
          lineHeight: 1.45
        }
      }, "Rates not yet available for ", year, ".")
    : periods.map((period, index) => {
        const lines = [
          ['Business', period.business, CAT_COLORS.Business.bg],
          ['Medical / Moving', period.medical, CAT_COLORS.Medical.bg],
          ['Charity', period.charity, CAT_COLORS.Charity.bg]
        ].map(([label, rate, color]) => /*#__PURE__*/React.createElement("div", {
          key: label,
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 12,
            padding: '6px 0'
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 13,
            fontWeight: 600,
            color
          }
        }, label), /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 15,
            fontWeight: 700,
            color: 'var(--ink, #1a1a1a)',
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: -0.2,
            whiteSpace: 'nowrap'
          }
        }, formatRate(rate), /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--muted, #8E8E93)',
            marginLeft: 4
          }
        }, "/mi"))));
        return /*#__PURE__*/React.createElement("div", {
          key: period.start,
          style: {
            padding: '14px 16px',
            borderBottom: index < periods.length - 1 ? '0.5px solid var(--border, #F0F0F5)' : 'none'
          }
        }, /*#__PURE__*/React.createElement("div", {
          style: {
            fontSize: 13,
            fontWeight: 700,
            color: 'var(--ink, #1a1a1a)',
            marginBottom: 4,
            letterSpacing: -0.2
          }
        }, period.label), lines);
      });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      marginBottom: 12
    }
  }, header, body);
}

function ReportsScreen({
  trips,
  accent,
  onTripPress
}) {
  const [year, setYear] = useState('2026');
  const [tab, setTab] = useState('summary');
  const [exportOpen,setExportOpen]=useState(false);
  const [itemLimit,setItemLimit]=useState(60);
  const [exportScope,setExportScope]=useState(null);
  // drill: null | {category} | {category, business}
  const [drill, setDrill] = useState(null);
  const years = ['2026', '2025', '2024', '2023'];
  const yearTrips = trips.filter(t=>String(t.date).slice(0,4)===year);
  const totalMiles = yearTrips.reduce((s, t) => s + t.miles, 0);
  const totalDed = yearTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0);
  const byCat = Object.create(null);
  yearTrips.forEach(t => {
    if (!byCat[t.category]) byCat[t.category] = {
      miles: 0,
      ded: 0,
      count: 0
    };
    byCat[t.category].miles += t.miles;
    byCat[t.category].ded += deduction(t.miles, t.category, t.date);
    byCat[t.category].count++;
  });

  // Business breakdown — only for Business category
  const businessTrips = yearTrips.filter(t => t.category === 'Business');
  const byBiz = Object.create(null);
  businessTrips.forEach(t => {
    const key = businessOf(t.entity) || 'Other';
    if (!byBiz[key]) byBiz[key] = {
      miles: 0,
      ded: 0,
      count: 0,
      trips: []
    };
    byBiz[key].miles += t.miles;
    byBiz[key].ded += deduction(t.miles, t.category, t.date);
    byBiz[key].count++;
    byBiz[key].trips.push(t);
  });
  const businessTotalMiles = businessTrips.reduce((s, t) => s + t.miles, 0);

  // Drill-down detail data
  let drillTrips = [];
  let drillTitle = '',
    drillSubtitle = '',
    drillColor = accent,
    drillLight = '#F2F2F7';
  if (drill) {
    if (drill.business) {
      const info = BUSINESS_INFO[drill.business];
      drillTrips = byBiz[drill.business]?.trips || [];
      drillTitle = info ? info.full : drill.business;
      drillSubtitle = info ? info.desc : 'Business trips';
      drillColor = info ? info.color : accent;
      drillLight = info ? info.light : '#F2F2F7';
    } else if (drill.category) {
      drillTrips = yearTrips.filter(t => t.category === drill.category);
      drillTitle = drill.category;
      drillSubtitle = `${drillTrips.length} trip${drillTrips.length !== 1 ? 's' : ''} this year`;
      drillColor = CAT_COLORS[drill.category]?.bg || accent;
      drillLight = CAT_COLORS[drill.category]?.light || '#F2F2F7';
    }
  }
  if(exportOpen)return React.createElement(ExportPanel,{year,trips:exportScope||yearTrips,onClose:()=>{setExportOpen(false);setExportScope(null)}});
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      paddingBottom: 100
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      background: 'var(--card, white)',
      borderBottom: '0.5px solid #F0F0F5'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 15,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)'
    }
  }, "Mileage Report"),React.createElement("button",{className:"quiet",onClick:()=>setExportOpen(true)},"Export & send"), /*#__PURE__*/React.createElement("select", {
    value: year,
    onChange: e => {setYear(e.target.value);setDrill(null)},
    style: {
      background: `${accent}15`,
      border: 'none',
      borderRadius: 8,
      padding: '6px 10px',
      fontSize: 14,
      fontWeight: 700,
      color: accent,
      fontFamily: 'Inter, sans-serif',
      outline: 'none'
    }
  }, years.map(y => /*#__PURE__*/React.createElement("option", {
    key: y,
    value: y
  }, y)))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 16px 0',
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '14px 14px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)'
    }
  }, totalMiles.toFixed(1)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      marginTop: 2
    }
  }, "Total Miles")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '14px 14px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      color: '#34C759'
    }
  }, fmt$(totalDed)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      marginTop: 2
    }
  }, "Est. Deduction")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '14px 14px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 24,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)'
    }
  }, yearTrips.length), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      marginTop: 2
    }
  }, "Trips"))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      background: 'rgba(142,142,147,0.12)',
      borderRadius: 10,
      padding: 3
    }
  }, ['summary', 'itemized'].map(t => /*#__PURE__*/React.createElement("button", {
    key: t,
    onClick: () => {
      setTab(t);
      setDrill(null);
    },
    style: {
      flex: 1,
      padding: '7px',
      borderRadius: 8,
      border: 'none',
      background: tab === t ? 'white' : 'none',
      color: tab === t ? '#1a1a1a' : '#8E8E93',
      fontSize: 13,
      fontWeight: tab === t ? 700 : 500,
      cursor: 'pointer',
      outline: 'none',
      boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
      textTransform: 'capitalize',
      transition: 'all 0.15s'
    }
  }, t.charAt(0).toUpperCase() + t.slice(1))))), tab === 'summary' && !drill && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    },
    className: "screen-anim"
  }, Object.entries(byCat).map(([cat, data]) => {
    const c = CAT_COLORS[cat];
    const pct = data.miles / totalMiles * 100;
    const isBusiness = cat === 'Business';
    return /*#__PURE__*/React.createElement("button", {
      key: cat,
      onClick: () => setDrill({
        category: cat
      }),
      style: {
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        outline: 'none',
        background: 'var(--card, white)',
        borderRadius: 14,
        padding: '14px 16px',
        marginBottom: 10,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        border: 'none',
        fontFamily: 'inherit',
        transition: 'transform 0.12s'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(CatPill, {
      cat: cat
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        color: 'var(--muted, #8E8E93)'
      }
    }, data.count, " trip", data.count !== 1 ? 's' : ''), isBusiness && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        fontWeight: 700,
        color: c.text,
        background: c.light,
        padding: '2px 7px',
        borderRadius: 10
      }
    }, Object.keys(byBiz).length, " entities")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'right'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 14,
        fontWeight: 700,
        color: 'var(--ink, #1a1a1a)'
      }
    }, data.miles.toFixed(1), " mi"), data.ded > 0 && /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#34C759',
        fontWeight: 600
      }
    }, fmt$(data.ded))), /*#__PURE__*/React.createElement(Icon, {
      name: "chevronR",
      size: 14,
      color: "#C7C7CC"
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 5,
        background: 'var(--surface, #F2F2F7)',
        borderRadius: 3
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: '100%',
        width: `${pct}%`,
        background: c.bg,
        borderRadius: 3,
        transition: 'width 0.6s ease'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: 'var(--muted, #8E8E93)',
        marginTop: 4
      }
    }, pct.toFixed(0), "% of total miles", isBusiness ? ' · Tap to drill into businesses' : ''));
  }), /*#__PURE__*/React.createElement(IrsRatesByPeriod, {
    year
  }), tab === 'summary' && drill && drill.category === 'Business' && !drill.business && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setDrill(null),
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      background: 'none',
      border: 'none',
      padding: '4px 0 12px',
      cursor: 'pointer',
      outline: 'none',
      color: accent,
      fontSize: 14,
      fontWeight: 600,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chevronL",
    size: 14,
    color: accent
  }), " Back to Categories"), /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, ${CAT_COLORS.Business.bg} 0%, ${CAT_COLORS.Business.bg}CC 100%)`,
      borderRadius: 16,
      padding: '14px 16px',
      marginBottom: 12,
      color: 'white'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      opacity: 0.8,
      marginBottom: 2
    }
  }, "BUSINESS \xB7 ", year), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800
    }
  }, businessTotalMiles.toFixed(1), " mi"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      opacity: 0.85,
      marginTop: 2
    }
  }, fmt$(businessTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0)), " deduction \xB7 ", businessTrips.length, " trips \xB7 ", Object.keys(byBiz).length, " entities")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      padding: '0 4px 8px'
    }
  }, "By Entity"), Object.entries(byBiz).sort((a, b) => b[1].miles - a[1].miles).map(([biz, data]) => {
    const info = BUSINESS_INFO[biz] || {
      full: biz,
      desc: 'Other business',
      color: 'var(--muted, #8E8E93)',
      light: '#F2F2F7'
    };
    const pct = data.miles / businessTotalMiles * 100;
    return /*#__PURE__*/React.createElement("button", {
      key: biz,
      onClick: () => setDrill({
        category: 'Business',
        business: biz
      }),
      style: {
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        outline: 'none',
        background: 'var(--card, white)',
        borderRadius: 14,
        padding: '14px 16px',
        marginBottom: 10,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        border: 'none',
        fontFamily: 'inherit'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 40,
        height: 40,
        borderRadius: 10,
        background: info.light,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 800,
        color: info.color,
        letterSpacing: 0.3
      }
    }, biz)), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 14,
        fontWeight: 700,
        color: 'var(--ink, #1a1a1a)'
      }
    }, info.full), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: 'var(--muted, #8E8E93)'
      }
    }, info.desc, " \xB7 ", data.count, " trip", data.count !== 1 ? 's' : '')), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'right'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 14,
        fontWeight: 700,
        color: 'var(--ink, #1a1a1a)'
      }
    }, data.miles.toFixed(1), " mi"), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#34C759',
        fontWeight: 600
      }
    }, fmt$(data.ded))), /*#__PURE__*/React.createElement(Icon, {
      name: "chevronR",
      size: 14,
      color: "#C7C7CC"
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 5,
        background: 'var(--surface, #F2F2F7)',
        borderRadius: 3
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: '100%',
        width: `${pct}%`,
        background: info.color,
        borderRadius: 3,
        transition: 'width 0.6s ease'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: 'var(--muted, #8E8E93)',
        marginTop: 4
      }
    }, pct.toFixed(0), "% of business miles"));
  })), tab === 'summary' && drill && drill.business && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setDrill({
      category: 'Business'
    }),
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      background: 'none',
      border: 'none',
      padding: '4px 0 12px',
      cursor: 'pointer',
      outline: 'none',
      color: drillColor,
      fontSize: 14,
      fontWeight: 600,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chevronL",
    size: 14,
    color: drillColor
  }), " Back to Businesses"), /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, ${drillColor} 0%, ${drillColor}CC 100%)`,
      borderRadius: 16,
      padding: '16px',
      marginBottom: 12,
      color: 'white'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 44,
      height: 44,
      borderRadius: 12,
      background: 'rgba(255,255,255,0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      fontWeight: 800,
      color: 'white'
    }
  }, drill.business)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 700
    }
  }, drillTitle), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      opacity: 0.8
    }
  }, drillSubtitle))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16,
      paddingTop: 10,
      borderTop: '1px solid rgba(255,255,255,0.2)'
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      opacity: 0.7
    }
  }, "MILES"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 800
    }
  }, drillTrips.reduce((s, t) => s + t.miles, 0).toFixed(1))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      opacity: 0.7
    }
  }, "DEDUCTION"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 800
    }
  }, fmt$(drillTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0)))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      opacity: 0.7
    }
  }, "TRIPS"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 800
    }
  }, drillTrips.length)))), (() => {
    const destMap = Object.create(null);
    drillTrips.forEach(t => {
      const d = shortAddr(t.to);
      destMap[d] = (destMap[d] || 0) + t.miles;
    });
    const topDests = Object.entries(destMap).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const topMax = topDests[0]?.[1] || 1;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: 'var(--card, white)',
        borderRadius: 14,
        padding: '12px 16px',
        marginBottom: 12,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: 'var(--muted, #8E8E93)',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 10
      }
    }, "Top Destinations"), topDests.map(([dest, mi]) => /*#__PURE__*/React.createElement("div", {
      key: dest,
      style: {
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 3
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 500,
        color: 'var(--ink, #1a1a1a)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        maxWidth: '70%'
      }
    }, dest), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 600,
        color: drillColor
      }
    }, mi.toFixed(1), " mi")), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 4,
        background: 'var(--surface, #F2F2F7)',
        borderRadius: 2
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: '100%',
        width: `${mi / topMax * 100}%`,
        background: drillColor,
        borderRadius: 2
      }
    })))));
  })(), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--muted, #8E8E93)',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      padding: '0 4px 8px'
    }
  }, "All Trips"), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, drillTrips.map(trip => /*#__PURE__*/React.createElement(TripRow, {
    key: trip.id,
    trip: trip,
    accent: drillColor,
    onPress: () => onTripPress && onTripPress(trip)
  }))), /*#__PURE__*/React.createElement("button", {onClick:()=>{setExportScope(drillTrips);setExportOpen(true)},
    style: {
      width: '100%',
      marginTop: 14,
      padding: '13px',
      borderRadius: 12,
      border: 'none',
      background: drillColor,
      color: 'white',
      fontSize: 14,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    size: 16,
    color: "white"
  }), "Export ", drill.business, " Report")), tab === 'summary' && drill && drill.category && drill.category !== 'Business' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setDrill(null),
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      background: 'none',
      border: 'none',
      padding: '4px 0 12px',
      cursor: 'pointer',
      outline: 'none',
      color: drillColor,
      fontSize: 14,
      fontWeight: 600,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chevronL",
    size: 14,
    color: drillColor
  }), " Back to Categories"), /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(135deg, ${drillColor} 0%, ${drillColor}CC 100%)`,
      borderRadius: 16,
      padding: '14px 16px',
      marginBottom: 12,
      color: 'white'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      opacity: 0.8,
      marginBottom: 2
    }
  }, drill.category.toUpperCase(), " \xB7 ", year), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800
    }
  }, drillTrips.reduce((s, t) => s + t.miles, 0).toFixed(1), " mi"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      opacity: 0.85,
      marginTop: 2
    }
  }, fmt$(drillTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0)), " deduction \xB7 ", drillTrips.length, " trips")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, drillTrips.map(trip => /*#__PURE__*/React.createElement(TripRow, {
    key: trip.id,
    trip: trip,
    accent: drillColor,
    onPress: () => onTripPress && onTripPress(trip)
  })))), tab === 'itemized' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px 0'
    },
    className: "screen-anim"
  }, yearTrips.length > 0 && (() => {
    const totMi = yearTrips.reduce((s, t) => s + t.miles, 0);
    const totDed = yearTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0);
    const bizMi = yearTrips.filter(t => t.category === 'Business').reduce((s, t) => s + t.miles, 0);
    const medMi = yearTrips.filter(t => t.category === 'Medical').reduce((s, t) => s + t.miles, 0);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: 'var(--card, white)',
        borderRadius: 14,
        padding: '14px 16px',
        marginBottom: 10,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        display: 'flex',
        gap: 0
      }
    }, [{
      label: 'Business',
      val: fmtMi(bizMi),
      color: '#007AFF'
    }, {
      label: 'Medical',
      val: fmtMi(medMi),
      color: '#FF3B30'
    }, {
      label: 'Total',
      val: fmtMi(totMi),
      color: 'var(--ink, #1a1a1a)'
    }, {
      label: 'Earned',
      val: fmt$(totDed),
      color: '#34C759'
    }].map((s, i, arr) => /*#__PURE__*/React.createElement("div", {
      key: s.label,
      style: {
        flex: 1,
        textAlign: 'center',
        borderRight: i < arr.length - 1 ? '0.5px solid #F0F0F5' : 'none',
        padding: '0 6px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 15,
        fontWeight: 800,
        color: s.color
      }
    }, s.val), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 9,
        color: 'var(--muted, #8E8E93)',
        marginTop: 2,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 0.4
      }
    }, s.label))));
  })(), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, yearTrips.length === 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '32px 20px',
      textAlign: 'center',
      color: 'var(--muted, #8E8E93)'
    }
  }, "No trips for ", year), yearTrips.slice(0,itemLimit).map((trip, idx) => {
    const ded = deduction(trip.miles, trip.category, trip.date);
    const c = CAT_COLORS[trip.category] || CAT_COLORS['Personal'];
    return /*#__PURE__*/React.createElement("div", {
      key: trip.id,
      onClick: () => onTripPress(trip),
      style: {
        padding: '12px 14px',
        borderBottom: idx < yearTrips.length - 1 ? '0.5px solid #F0F0F5' : 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        cursor: 'pointer',
        background: 'var(--card, white)'
      },
      onTouchStart: e => e.currentTarget.style.background = 'var(--surface)',
      onTouchEnd: e => e.currentTarget.style.background = 'var(--card)'
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 34,
        height: 34,
        borderRadius: 10,
        background: c.light,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "car",
      size: 16,
      color: c.text
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        marginBottom: 2
      }
    }, /*#__PURE__*/React.createElement(CatPill, {
      cat: trip.category,
      small: true
    }), trip.entity && BUSINESS_INFO[trip.entity] && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        fontWeight: 700,
        color: BUSINESS_INFO[trip.entity].color
      }
    }, "\xB7 ", trip.entity)), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: 'var(--muted, #8E8E93)'
      }
    }, fmtDate(trip.date), trip.purpose ? ' · ' + trip.purpose : '')), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'right',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 15,
        fontWeight: 800,
        color: 'var(--ink, #1a1a1a)'
      }
    }, fmtMi(trip.miles)), ded > 0 && /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#34C759',
        fontWeight: 700
      }
    }, fmt$(ded))), /*#__PURE__*/React.createElement(Icon, {
      name: "chevronR",
      size: 12,
      color: "#C7C7CC"
    }));
  }))), /*#__PURE__*/React.createElement("div", {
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
  }, yearTrips.length>itemLimit&&React.createElement("button",{className:"quiet",onClick:()=>setItemLimit(n=>n+60)},"Show more report rows"),"Export ", year, " Trips"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const rows = [['Date', 'From','To','Miles', 'Category', 'Entity', 'Purpose', 'Notes', 'Deduction', 'IRS Rate'], ...yearTrips.map(t => [t.date,t.from||'',t.to||'', t.miles, t.category, t.entity || '', t.purpose||'', t.notes||'', deduction(t.miles, t.category, t.date).toFixed(2), rateFor(t.category, t.date) || 0])];
      const csv = exportCsv(rows);
      const blob = new Blob([csv], {
        type: 'text/csv;charset=utf-8;'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MileVault_${year}_trips.csv`;
      a.click();
      URL.revokeObjectURL(url);
    },
    style: {
      flex: 1,
      padding: '14px 8px',
      borderRadius: 12,
      border: 'none',
      background: 'var(--card, white)',
      cursor: 'pointer',
      outline: 'none',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 5
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    size: 20,
    color: "#34C759"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--ink-secondary, #3a3a3c)'
    }
  }, "CSV / Excel"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 9,
      color: 'var(--muted, #8E8E93)'
    }
  }, "All trip data")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const title = `MileVault Pro — ${year} Mileage Report`;
      const totMi = yearTrips.reduce((s, t) => s + t.miles, 0);
      const totDed = yearTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0);
      const bycat = {};
      yearTrips.forEach(t => {
        bycat[t.category] = bycat[t.category] || {
          miles: 0,
          ded: 0,
          count: 0
        };
        bycat[t.category].miles += t.miles;
        bycat[t.category].ded += deduction(t.miles, t.category, t.date);
        bycat[t.category].count++;
      });
      const lines = [title, '='.repeat(title.length), '', `Generated: ${new Date().toLocaleDateString()}   Tax Year: ${year}`, '', 'SUMMARY', `Total Miles:      ${totMi.toFixed(1)} mi`, `Total Deduction:  $${totDed.toFixed(2)}`, `Total Trips:      ${yearTrips.length}`, '', 'BY CATEGORY', ...Object.entries(bycat).map(([cat, d]) => `  ${cat.padEnd(12)} ${d.miles.toFixed(1)} mi   $${d.ded.toFixed(2)}`), '', 'IRS RATES', rateSummary(year), '', 'ITEMIZED LOG', 'Date         Miles  Category    Entity        Deduction  Purpose', '-'.repeat(72), ...yearTrips.map(t => `${t.date}   ${String(t.miles.toFixed(1)).padStart(5)}  ${(t.category || '').padEnd(10)}  ${(t.entity || '—').padEnd(12)}  $${deduction(t.miles, t.category, t.date).toFixed(2).padStart(7)}  ${t.purpose || ''}`)];
      const text = lines.join('\n');
      const blob = new Blob([text], {
        type: 'text/plain'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MileVault_${year}_IRS_report.txt`;
      a.click();
      URL.revokeObjectURL(url);
    },
    style: {
      flex: 1,
      padding: '14px 8px',
      borderRadius: 12,
      border: 'none',
      background: 'var(--card, white)',
      cursor: 'pointer',
      outline: 'none',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 5
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    size: 20,
    color: "#FF9500"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--ink-secondary, #3a3a3c)'
    }
  }, "IRS Format"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 9,
      color: 'var(--muted, #8E8E93)'
    }
  }, "Tax-ready report")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const w = window.open('', '_blank');
      if (!w) {
        alert('Please allow pop-ups to export PDF.');
        return;
      }
      const totMi = yearTrips.reduce((s, t) => s + t.miles, 0);
      const totDed = yearTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0);
      w.document.write(`<!DOCTYPE html><html><head><title>MileVault ${year} Report</title>
              <style>body{font-family:-apple-system,sans-serif;padding:32px;color:#1a1a1a}
              h1{font-size:24px;margin-bottom:4px}p.sub{color:#8E8E93;margin:0 0 24px}
              .stats{display:flex;gap:20px;margin-bottom:24px}
              .stat{background:#F2F2F7;padding:12px 16px;border-radius:10px;min-width:100px}
              .stat-val{font-size:22px;font-weight:800}.stat-lbl{font-size:11px;color:#8E8E93;margin-top:2px}
              table{width:100%;border-collapse:collapse;font-size:13px}
              th{text-align:left;padding:8px 10px;background:#F2F2F7;font-size:11px;text-transform:uppercase;letter-spacing:0.5px}
              td{padding:9px 10px;border-bottom:1px solid #F0F0F5}
              .ded{color:#34C759;font-weight:700}
              @media print{.no-print{display:none}}</style></head><body>
              <h1>MileVault Pro — ${year} Mileage Report</h1>
              <p class="sub">Generated ${new Date().toLocaleDateString()} · Mileage records</p>
              <div class="stats">
                <div class="stat"><div class="stat-val">${totMi.toFixed(1)} mi</div><div class="stat-lbl">Total Miles</div></div>
                <div class="stat"><div class="stat-val" style="color:#34C759">$${totDed.toFixed(2)}</div><div class="stat-lbl">Est. Deduction</div></div>
                <div class="stat"><div class="stat-val">${yearTrips.length}</div><div class="stat-lbl">Trips</div></div>
              </div>
              <table><thead><tr><th>Date</th><th>From</th><th>To</th><th>Miles</th><th>Category</th><th>Entity</th><th>Purpose</th><th>Deduction</th></tr></thead><tbody>
              ${yearTrips.map(t => `<tr><td>${html(t.date)}</td><td>${html(t.from)}</td><td>${html(t.to)}</td><td>${Number(t.miles).toFixed(1)}</td><td>${html(t.category)}</td><td>${html(t.entity)}</td><td>${html(t.purpose)}</td><td class="ded">$${deduction(t.miles, t.category, t.date).toFixed(2)}</td></tr>`).join('')}
              </tbody></table>
              <p style="margin-top:24px;font-size:11px;color:#8E8E93">Rates applied by trip date. Moving requires eligibility.</p>
              <button class="no-print" onclick="window.print()" style="margin-top:16px;padding:12px 24px;background:#007AFF;color:white;border:none;border-radius:10px;font-size:15px;cursor:pointer">Save as PDF</button>
              </body></html>`);
      w.document.close();
    },
    style: {
      flex: 1,
      padding: '14px 8px',
      borderRadius: 12,
      border: 'none',
      background: 'var(--card, white)',
      cursor: 'pointer',
      outline: 'none',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 5
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    size: 20,
    color: accent
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'var(--ink-secondary, #3a3a3c)'
    }
  }, "PDF Report"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 9,
      color: 'var(--muted, #8E8E93)'
    }
  }, "Print / share"))))));
}
export { ReportsScreen };
