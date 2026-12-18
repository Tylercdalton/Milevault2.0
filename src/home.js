import { deduction, formatRate } from './domain.js';
import React from "react";
import { Icon, fmt$, fmtMi, CAT_COLORS, SwipeableRow, TripRow } from './shared.js';

function HomeScreen({
  trips,
  accent,
  onAddTrip,
  onTripPress,
  onStartTrip,
  onViewAll,
  onDeleteTrip, productivity
}) {
  const now = new Date();
  const monthLabel = now.toLocaleString('default', {
    month: 'long'
  }) + ' ' + now.getFullYear();
  const yearTrips=trips.filter(t=>String(t.date).startsWith('2026'));
  const totalMiles = yearTrips.reduce((s, t) => s + t.miles, 0);
  const totalDed = yearTrips.reduce((s, t) => s + deduction(t.miles, t.category, t.date), 0);

  // By-category summary
  const byCat = {};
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
  const catEntries = Object.entries(byCat).sort((a, b) => b[1].miles - a[1].miles);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface, #F2F2F7)',
      minHeight: '100%',
      paddingBottom: 100,
      overflowY: 'auto'
    },
    className: "screen-anim"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: `linear-gradient(160deg, ${accent} 0%, ${accent}DD 100%)`,
      padding: '18px 20px 24px',
      position: 'relative',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: -30,
      right: -30,
      width: 160,
      height: 160,
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.07)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 40,
      right: 60,
      width: 80,
      height: 80,
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.05)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.85)',
      fontSize: 14,
      fontWeight: 600
    }
  }, '2026 overview'), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: 10,
      background: 'rgba(255,255,255,0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "barChart",
    size: 18,
    color: "white"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'white',
      fontSize: 44,
      fontWeight: 800,
      lineHeight: 1,
      marginBottom: 4
    }
  }, fmt$(totalDed)), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.7)',
      fontSize: 13,
      fontWeight: 500,
      marginBottom: 20
    }
  }, "Est. Deduction"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, [{
    label: 'Trips Logged',
    value: yearTrips.length
  }, {
    label: 'Total Mileage',
    value: fmtMi(totalMiles)
  }, {
    label: 'Tax Year',
    value: now.getFullYear()
  }].map(s => /*#__PURE__*/React.createElement("div", {
    key: s.label,
    style: {
      flex: 1,
      background: 'rgba(255,255,255,0.15)',
      borderRadius: 12,
      padding: '10px 10px 8px',
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'white',
      fontSize: 16,
      fontWeight: 800,
      lineHeight: 1
    }
  }, s.value), /*#__PURE__*/React.createElement("div", {
    style: {
      color: 'rgba(255,255,255,0.65)',
      fontSize: 10,
      marginTop: 4,
      fontWeight: 500
    }
  }, s.label))))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '14px 16px',
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: '#6B6B6B',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginBottom: 12
    }
  }, "Track a Trip"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onStartTrip,
    style: {
      flex: 1,
      padding: '14px 10px',
      borderRadius: 14,
      border: 'none',
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit',
      background: `linear-gradient(145deg, ${accent} 0%, #34C759 100%)`,
      boxShadow: `0 4px 14px ${accent}33`,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7
    },
    onTouchStart: e => e.currentTarget.style.opacity = '0.85',
    onTouchEnd: e => e.currentTarget.style.opacity = '1'
  }, /*#__PURE__*/React.createElement("svg", {
    width: "22",
    height: "22",
    viewBox: "0 0 24 24",
    fill: "white"
  }, /*#__PURE__*/React.createElement("polygon", {
    points: "5 3 19 12 5 21 5 3"
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'white',
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: 0.2
    }
  }, "Start GPS trip")), /*#__PURE__*/React.createElement("button", {
    onClick: onAddTrip,
    style: {
      flex: 1,
      padding: '14px 10px',
      borderRadius: 14,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit',
      border: `1.5px solid ${accent}30`,
      background: 'var(--card, white)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7
    },
    onTouchStart: e => e.currentTarget.style.background = '#F5F5F7',
    onTouchEnd: e => e.currentTarget.style.background = 'white'
  }, /*#__PURE__*/React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: accent,
    strokeWidth: "2.2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M12 20h9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 9.5-9.5z"
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      color: accent,
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: 0.2
    }
  }, "Log Manually"))), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '10px 0 0',
      fontSize: 11,
      lineHeight: 1.4,
      color: 'var(--muted, #8E8E93)'
    }
  }, window.MileVaultNative?.backgroundGps
    ? 'Native GPS can keep recording when the phone locks.'
    : 'Safari GPS needs MileVault open on screen. Background driving needs the iPhone app build.'))), productivity, catEntries.length > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: '#6B6B6B',
      textTransform: 'uppercase',
      letterSpacing: 0.6
    }
  }, "By Category")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)'
    }
  }, catEntries.map(([cat, data], idx) => {
    const c = CAT_COLORS[cat];
    const pct = totalMiles > 0 ? Math.round(data.miles / totalMiles * 100) : 0;
    return /*#__PURE__*/React.createElement("div", {
      key: cat,
      style: {
        padding: '13px 16px',
        borderBottom: idx < catEntries.length - 1 ? '0.5px solid #F0F0F5' : 'none'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 38,
        height: 38,
        borderRadius: 10,
        background: c.light,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "car",
      size: 18,
      color: c.text
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 2
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 16,
        fontWeight: 800,
        color: 'var(--ink, #1a1a1a)'
      }
    }, fmt$(data.ded)), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 600,
        color: 'var(--muted, #8E8E93)'
      }
    }, fmtMi(data.miles))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        color: 'var(--muted, #8E8E93)'
      }
    }, cat), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: c.text,
        fontWeight: 600
      }
    }, pct, "%")), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 3,
        background: 'var(--surface, #F2F2F7)',
        borderRadius: 2,
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: `${pct}%`,
        height: '100%',
        background: c.bg,
        borderRadius: 2
      }
    })))));
  }))), catEntries.length === 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '0 16px',
      background: 'var(--card, white)',
      borderRadius: 16,
      padding: '28px 20px',
      textAlign: 'center',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "map",
    size: 32,
    color: "#C7C7CC"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 700,
      color: 'var(--ink-secondary, #3a3a3c)',
      marginTop: 10,
      marginBottom: 4
    }
  }, "No trips yet"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      lineHeight: 1.5
    }
  }, "Tap Start GPS trip above to log your first GPS trip.")), trips.length > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '16px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: '#6B6B6B',
      textTransform: 'uppercase',
      letterSpacing: 0.6
    }
  }, "Recent Trips"), /*#__PURE__*/React.createElement("button", {
    onClick: onViewAll,
    style: {
      background: 'none',
      border: 'none',
      color: accent,
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      fontFamily: 'inherit'
    }
  }, "View all")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 6px rgba(0,0,0,0.06)'
    }
  }, trips.slice(0, 4).map(trip => /*#__PURE__*/React.createElement(SwipeableRow, {
    key: trip.id,
    onDelete: () => onDeleteTrip && onDeleteTrip(trip.id)
  }, /*#__PURE__*/React.createElement(TripRow, {
    trip: trip,
    accent: accent,
    onPress: () => onTripPress(trip)
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '16px 16px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 14,
      padding: '12px 14px',
      display: 'flex',
      gap: 12,
      alignItems: 'center',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: 10,
      background: '#FFF5E6',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "dollar",
    size: 16,
    color: "#FF9500"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 600,
      color: 'var(--ink, #1a1a1a)'
    }
  }, "2026 IRS Mileage Rates"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)',
      marginTop: 2,
      lineHeight: 1.4
    }
  }, "Jan–Jun ", formatRate(0.725), "/mi · Jul–Dec ", formatRate(0.76), "/mi business")))));
}
export { HomeScreen };
