import { useState, PrefsContext, Icon, SwipeableRow, TripRow, fmtMi } from './shared.js';
import React from "react";

function TripsScreen({
  trips,
  accent,
  onTripPress,
  onAddTrip,
  onImport,
  onDeleteTrip
}) {
  const [search, setSearch] = useState('');
  const [limit,setLimit]=useState(60);
  const [filter, setFilter] = useState('All');
  const {prefs}=React.useContext(PrefsContext);const cats=['All','Business','Medical','Charity','Moving','Personal'].filter(c=>!(prefs.hiddenCategories||[]).includes(c));
  const filtered = trips.filter(t => {
    const matchCat = filter === 'All' || t.category === filter;
    const matchSearch = !search || String(t.from||'').toLowerCase().includes(search.toLowerCase()) || String(t.to||'').toLowerCase().includes(search.toLowerCase()) || String(t.purpose||'').toLowerCase().includes(search.toLowerCase())||String(t.entity||'').toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });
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
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: '#6B6B6B',
      textTransform: 'uppercase',
      letterSpacing: 0.5
    }
  }, "All Trips"), /*#__PURE__*/React.createElement("button", {
    onClick: onImport,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      padding: '7px 12px',
      background: `${accent}15`,
      border: 'none',
      borderRadius: 20,
      color: accent,
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      outline: 'none'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    size: 14,
    color: accent
  }), " Import")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'rgba(142,142,147,0.12)',
      borderRadius: 12,
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '10px 14px',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "map",
    size: 16,
    color: "#8E8E93"
  }), /*#__PURE__*/React.createElement("input", {
    value: search,
    onChange: e => {setSearch(e.target.value);setLimit(60)},
    placeholder: "Search trips...",
    style: {
      flex: 1,
      background: 'none',
      border: 'none',
      outline: 'none',
      fontSize: 15,
      color: 'var(--ink, #1a1a1a)',
      fontFamily: 'Inter, sans-serif'
    }
  }), search && /*#__PURE__*/React.createElement("button", {
    onClick: () => setSearch(''),
    style: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    size: 14,
    color: "#8E8E93"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      flexWrap:'wrap',
      paddingBottom: 12
    }
  }, cats.map(cat => /*#__PURE__*/React.createElement("button", {
    key: cat,
    onClick: () => {setFilter(cat);setLimit(60)},
    style: {
      padding: '5px 14px',
      borderRadius: 20,
      border: 'none',
      background: filter === cat ? accent : 'rgba(142,142,147,0.12)',
      color: filter === cat ? 'white' : 'var(--ink-secondary, #3a3a3c)',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      outline: 'none',
      transition: 'all 0.15s'
    }
  }, cat)))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--card, white)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }
  }, filtered.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '40px 20px',
      textAlign: 'center',
      color: 'var(--muted, #8E8E93)'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "car",
    size: 32,
    color: "#C7C7CC"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: 14,
      fontWeight: 600
    }
  }, trips.length === 0 ? 'No trips logged yet' : 'No trips match your search'), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 4,
      fontSize: 12,
      color: '#C7C7CC'
    }
  }, trips.length === 0 ? 'Go to Home and tap START to track your first trip' : 'Try a different search or filter')) : filtered.slice(0,limit).map(trip => /*#__PURE__*/React.createElement(SwipeableRow, {
    key: trip.id,
    onDelete: () => onDeleteTrip && onDeleteTrip(trip.id)
  }, /*#__PURE__*/React.createElement(TripRow, {
    trip: trip,
    accent: accent,
    onPress: () => onTripPress(trip)
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      fontSize: 12,
      color: 'var(--muted, #8E8E93)',
      marginTop: 12
    }
  }, filtered.length>limit&&React.createElement("button",{className:"secondary",onClick:()=>setLimit(n=>n+60)},"Show more trips"),React.createElement("div",null,filtered.length, " trip", filtered.length !== 1 ? 's' : '', " \xB7 ", fmtMi(filtered.reduce((s, t) => s + t.miles, 0)), " total"))));
}
export { TripsScreen };
