import React from "react";
import { deduction } from './domain.js';

function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }

const {
  useState,
  useEffect,
  useRef,
  useCallback
} = React;

const CAT_COLORS = {
  Business: {
    bg: '#007AFF',
    light: '#EBF4FF',
    text: '#007AFF'
  },
  Medical: {
    bg: '#FF3B30',
    light: '#FFEEED',
    text: '#FF3B30'
  },
  Charity: {
    bg: '#34C759',
    light: '#E8FBF0',
    text: '#34C759'
  },
  Moving: {
    bg: '#FF9500',
    light: '#FFF5E6',
    text: '#FF9500'
  },
  Personal: {
    bg: '#8E8E93',
    light: '#F2F2F7',
    text: '#8E8E93'
  }
};

const BUSINESS_INFO_DEFAULTS = {};

let BUSINESS_INFO = (() => {
  try {
    const s = JSON.parse(localStorage.getItem('mv_businesses') || 'null');
    if (s && typeof s === 'object' && !Array.isArray(s)) return s;
  } catch {}
  return {
    ...BUSINESS_INFO_DEFAULTS
  };
})();

const saveBizDB = db => {
  BUSINESS_INFO = db;
  localStorage.setItem('mv_businesses', JSON.stringify(db));
};

const businessOf = entity => {
  if (!entity) return null;
  if (Object.hasOwn(BUSINESS_INFO,entity)) return entity;
  return String(entity); // preserve historical labels
};

const DEFAULT_PREFS = {
  defaultBusiness: '',
  // '' | 'TEJ' | 'DIA' | 'B&B'
  hiddenCategories: [],
  // e.g. ['Moving','Personal']
  notifications: false,
  dark: false,
  gpsAutoTrack: false,
  irsAutoCheck: true,
  aiSuggestions: true
};

const loadPrefs = () => {
  try {
    const data=JSON.parse(localStorage.getItem('mv_prefs')||'{}')||{};return {...DEFAULT_PREFS,...data,hiddenCategories:Array.isArray(data.hiddenCategories)?data.hiddenCategories:[]};
  } catch {
    return {
      ...DEFAULT_PREFS
    };
  }
};

const savePrefs = p => localStorage.setItem('mv_prefs', JSON.stringify(p));

const PrefsContext = React.createContext({
  prefs: DEFAULT_PREFS,
  setPrefs: () => {}
});

const aiSuggest = (trip, allTrips) => {
  const text = `${trip.from || ''} ${trip.to || ''} ${trip.purpose || ''}`.toLowerCase();
  const out = {
    category: null,
    business: null,
    confidence: 0,
    reasons: []
  };

  // Find similar past trips
  const similar = allTrips.filter(t => {
    if (t.id === trip.id) return false;
    const tText = `${t.from} ${t.to} ${t.purpose}`.toLowerCase();
    const fromMatch = trip.from && t.from.toLowerCase().includes(trip.from.toLowerCase().slice(0, 8));
    const toMatch = trip.to && t.to.toLowerCase().includes(trip.to.toLowerCase().slice(0, 8));
    return fromMatch || toMatch;
  });
  if (similar.length > 0) {
    const cats = {};
    const bizs = {};
    similar.forEach(t => {
      cats[t.category] = (cats[t.category] || 0) + 1;
      if (t.entity) bizs[t.entity] = (bizs[t.entity] || 0) + 1;
    });
    const topCat = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];
    const topBiz = Object.entries(bizs).sort((a, b) => b[1] - a[1])[0];
    if (topCat) {
      out.category = topCat[0];
      out.confidence = Math.min(95, 60 + topCat[1] * 8);
      out.reasons.push(`Matches ${similar.length} past trip${similar.length > 1 ? 's' : ''} on similar route`);
    }
    if (topBiz) {
      out.business = topBiz[0];
      out.reasons.push(`Usually ${topBiz[0]} for this route`);
    }
  }

  // Keyword fallback
  if (!out.category) {
    const KEYWORDS = {
      Medical: ['hospital', 'clinic', 'doctor', 'medical', 'dentist', 'pharmacy visit', 'health', 'therapist', 'urgent care'],
      Charity: ['volunteer', 'donation', 'food bank', 'charity', 'red cross', 'goodwill', 'non-profit', 'church'],
      Moving: ['moving', 'storage unit', 'u-haul', 'new apartment', 'new house'],
      Personal: ['grocery', 'target', 'walmart', 'costco', 'restaurant', 'vacation', 'personal', 'errand'],
      Business: ['client', 'meeting', 'office', 'warehouse', 'supplier', 'bank', 'conference', 'trade show', 'vendor']
    };
    for (const [cat, words] of Object.entries(KEYWORDS)) {
      const hit = words.find(w => text.includes(w));
      if (hit) {
        out.category = cat;
        out.confidence = 72;
        out.reasons.push(`"${hit}" suggests ${cat}`);
        break;
      }
    }
  }

  // Business detection from text
  if (!out.business && trip.category === 'Business') {
    for (const biz of Object.keys(BUSINESS_INFO)) {
      if (text.includes(biz.toLowerCase())) {
        out.business = biz;
        out.reasons.push(`"${biz}" mentioned in route`);
        break;
      }
    }
  }
  return out;
};

const VAGUE_TERMS = ['errand', 'stuff', 'meeting', 'work', 'business', 'trip', 'drive', 'visit'];

const irsCheck = trip => {
  const issues = [];
  const wins = [];
  if (!trip.date) issues.push({
    level: 'error',
    msg: 'Date is required (IRS §274(d))'
  });else wins.push('Date logged');
  if (!trip.from || !trip.to) issues.push({
    level: 'error',
    msg: 'Both start and end locations required'
  });else if (trip.from.length < 5 || trip.to.length < 5) issues.push({
    level: 'warn',
    msg: 'Locations should be specific (street or business name)'
  });else wins.push('Specific locations');
  if (!trip.miles || parseFloat(trip.miles) <= 0) issues.push({
    level: 'error',
    msg: 'Mileage must be greater than zero'
  });else wins.push('Mileage recorded');
  const purpose = (trip.purpose || '').trim();
  if (!purpose) issues.push({
    level: 'error',
    msg: 'Business purpose is required by IRS'
  });else if (purpose.length < 10) issues.push({
    level: 'warn',
    msg: 'Purpose is too brief — describe WHO and WHY (e.g. "Meeting with Dr. Smith re: Q2 inventory")'
  });else if (VAGUE_TERMS.some(v => purpose.toLowerCase() === v || purpose.toLowerCase() === v + 's')) {
    issues.push({
      level: 'warn',
      msg: `"${purpose}" is too vague. Add specifics — who you met, what was discussed.`
    });
  } else wins.push('Detailed business purpose');
  if (trip.category === 'Business' && !trip.entity) {
    issues.push({
      level: 'warn',
      msg: 'Business entity recommended for multi-business filers'
    });
  } else if (trip.entity) wins.push('Entity assigned');
  const score = Math.max(0, 100 - issues.filter(i => i.level === 'error').length * 30 - issues.filter(i => i.level === 'warn').length * 10);
  return {
    issues,
    wins,
    score,
    compliant: issues.filter(i => i.level === 'error').length === 0
  };
};

function MapPreview({
  trip,
  height = 140,
  accent = '#007AFF'
}) {
  // Deterministic pseudo-random path based on trip id/string
  const seed = (trip.id || trip.from + trip.to).toString();
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = h * 31 + seed.charCodeAt(i) | 0;
  const rand = n => {
    h = (h * 9301 + 49297) % 233280;
    return Math.abs(h % n);
  };
  const w = 360;
  // Generate stylized streets
  const streets = [];
  for (let i = 0; i < 8; i++) {
    const y = 15 + i * (height - 30) / 8 + rand(8) - 4;
    streets.push({
      y,
      w: rand(200) + 100,
      x: rand(100)
    });
  }
  for (let i = 0; i < 10; i++) {
    const x = 20 + i * w / 10 + rand(8) - 4;
    streets.push({
      x,
      h: rand(80) + 40,
      y: rand(40),
      v: true
    });
  }

  // Route waypoints
  const startX = 30,
    startY = height - 30;
  const endX = w - 30,
    endY = 30;
  const midX1 = startX + (endX - startX) * 0.3 + rand(20) - 10;
  const midY1 = startY + (endY - startY) * 0.3 + rand(20) - 10;
  const midX2 = startX + (endX - startX) * 0.7 + rand(20) - 10;
  const midY2 = startY + (endY - startY) * 0.7 + rand(20) - 10;
  const path = `M ${startX} ${startY} Q ${midX1} ${midY1} ${midX2} ${midY2} T ${endX} ${endY}`;
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    height: height,
    viewBox: `0 0 ${w} ${height}`,
    style: {
      display: 'block'
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: `grid-${seed.slice(0, 6)}`,
    width: "40",
    height: "40",
    patternUnits: "userSpaceOnUse"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "40",
    height: "40",
    fill: "#F2F4F7"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M 40 0 L 0 0 0 40",
    fill: "none",
    stroke: "#E5E8ED",
    strokeWidth: "0.5"
  }))), /*#__PURE__*/React.createElement("rect", {
    width: w,
    height: height,
    fill: `url(#grid-${seed.slice(0, 6)})`
  }), streets.map((s, i) => s.v ? /*#__PURE__*/React.createElement("rect", {
    key: i,
    x: s.x,
    y: s.y,
    width: "3",
    height: s.h,
    fill: "#E0E5EC",
    rx: "1"
  }) : /*#__PURE__*/React.createElement("rect", {
    key: i,
    x: s.x,
    y: s.y,
    width: s.w,
    height: "3",
    fill: "#E0E5EC",
    rx: "1"
  })), /*#__PURE__*/React.createElement("rect", {
    x: rand(80) + 200,
    y: rand(40) + 50,
    width: "60",
    height: "30",
    fill: "#D5EFD5",
    rx: "6",
    opacity: "0.7"
  }), /*#__PURE__*/React.createElement("rect", {
    x: rand(60) + 30,
    y: rand(30) + 10,
    width: "55",
    height: "20",
    fill: "#CFE4F5",
    rx: "4",
    opacity: "0.7"
  }), /*#__PURE__*/React.createElement("path", {
    d: path,
    stroke: accent,
    strokeWidth: "6",
    fill: "none",
    strokeLinecap: "round",
    opacity: "0.18"
  }), /*#__PURE__*/React.createElement("path", {
    d: path,
    stroke: accent,
    strokeWidth: "3",
    fill: "none",
    strokeLinecap: "round",
    strokeDasharray: "0"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: startX,
    cy: startY,
    r: "8",
    fill: "white",
    stroke: "#34C759",
    strokeWidth: "3"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: startX,
    cy: startY,
    r: "3",
    fill: "#34C759"
  }), /*#__PURE__*/React.createElement("path", {
    d: `M ${endX} ${endY - 12} C ${endX - 7} ${endY - 12} ${endX - 7} ${endY - 2} ${endX} ${endY + 4} C ${endX + 7} ${endY - 2} ${endX + 7} ${endY - 12} ${endX} ${endY - 12} Z`,
    fill: "#FF3B30"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: endX,
    cy: endY - 7,
    r: "2.5",
    fill: "white"
  }), /*#__PURE__*/React.createElement("g", {
    transform: `translate(${(startX + endX) / 2 - 28} ${(startY + endY) / 2 - 10})`
  }, /*#__PURE__*/React.createElement("rect", {
    width: "56",
    height: "20",
    rx: "10",
    fill: "white",
    stroke: "#E5E5EA"
  }), /*#__PURE__*/React.createElement("text", {
    x: "28",
    y: "13",
    textAnchor: "middle",
    fontSize: "11",
    fontWeight: "700",
    fill: "#1a1a1a",
    fontFamily: "Inter, sans-serif"
  }, trip.miles ? `${parseFloat(trip.miles).toFixed(1)} mi` : '— mi')));
}

const getCurrentAddress = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) return reject('Geolocation not supported');
  navigator.geolocation.getCurrentPosition(async pos => {
    resolve(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
  }, err => reject(err.message), {
    enableHighAccuracy: true,
    timeout: 10000
  });
});

const SAMPLE_TRIPS = [];

const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 3958.8,
    dLat = (lat2 - lat1) * Math.PI / 180,
    dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.pow(Math.sin(dLon / 2), 2);
  return R * 2 * Math.asin(Math.sqrt(a));
};

const PARTNERS = [{
  name: 'Hiscox',
  category: 'Business Insurance',
  desc: 'Small business insurance tailored for freelancers. Save up to 15%.',
  color: '#1B4F8A',
  badge: 'Exclusive Deal',
  url: ''
}, {
  name: 'TurboTax',
  category: 'Tax Filing',
  desc: 'File your mileage deductions seamlessly. Import from MileVault.',
  color: '#00A651',
  badge: 'Partner',
  url: ''
}, {
  name: 'QuickBooks',
  category: 'Accounting',
  desc: 'Sync your trips automatically with QuickBooks Self-Employed.',
  color: '#2CA01C',
  badge: 'Featured',
  url: ''
}, {
  name: 'Ameritas',
  category: 'Dental & Vision',
  desc: 'Tyler Dental and Vision — comprehensive dental & vision coverage through Ameritas. Click to view your personalized plan.',
  color: '#00558C',
  badge: 'Your Plan',
  url: 'https://myplan.ameritas.com/id/010X6165'
}, {
  name: 'FreshBooks',
  category: 'Invoicing',
  desc: 'Create invoices with mileage built-in. 30-day free trial.',
  color: '#0075A2',
  badge: 'Trial',
  url: ''
}];

const Icon = ({
  name,
  size = 20,
  color = 'currentColor',
  strokeWidth = 1.8
}) => {
  const s = {
    width: size,
    height: size,
    display: 'block',
    flexShrink: 0
  };
  const props = {
    width: size,
    height: size,
    viewBox: `0 0 24 24`,
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round'
  };
  const icons = {
    home: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "9 22 9 12 15 12 15 22"
    })),
    list: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("line", {
      x1: "8",
      y1: "6",
      x2: "21",
      y2: "6"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "8",
      y1: "12",
      x2: "21",
      y2: "12"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "8",
      y1: "18",
      x2: "21",
      y2: "18"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "3",
      y1: "6",
      x2: "3.01",
      y2: "6"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "3",
      y1: "12",
      x2: "3.01",
      y2: "12"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "3",
      y1: "18",
      x2: "3.01",
      y2: "18"
    })),
    plus: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "5",
      x2: "12",
      y2: "19"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "5",
      y1: "12",
      x2: "19",
      y2: "12"
    })),
    barChart: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("rect", {
      x: "18",
      y: "3",
      width: "4",
      height: "18",
      rx: "1"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "10",
      y: "8",
      width: "4",
      height: "13",
      rx: "1"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "2",
      y: "13",
      width: "4",
      height: "8",
      rx: "1"
    })),
    report: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "14 2 14 8 20 8"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "16",
      y1: "13",
      x2: "8",
      y2: "13"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "16",
      y1: "17",
      x2: "8",
      y2: "17"
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "10 9 9 9 8 9"
    })),
    gift: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "20 12 20 22 4 22 4 12"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "2",
      y: "7",
      width: "20",
      height: "5"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "22",
      x2: "12",
      y2: "7"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"
    })),
    settings: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "12",
      r: "3"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
    })),
    car: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v7a2 2 0 01-2 2h-1"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "7",
      cy: "17",
      r: "2"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "17",
      cy: "17",
      r: "2"
    })),
    map: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polygon", {
      points: "1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "8",
      y1: "2",
      x2: "8",
      y2: "18"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "16",
      y1: "6",
      x2: "16",
      y2: "22"
    })),
    dollar: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "1",
      x2: "12",
      y2: "23"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"
    })),
    download: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "7 10 12 15 17 10"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "15",
      x2: "12",
      y2: "3"
    })),
    chevronR: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "9 18 15 12 9 6"
    })),
    chevronL: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "15 18 9 12 15 6"
    })),
    x: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("line", {
      x1: "18",
      y1: "6",
      x2: "6",
      y2: "18"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "6",
      y1: "6",
      x2: "18",
      y2: "18"
    })),
    check: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "20 6 9 17 4 12"
    })),
    share: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "18",
      cy: "5",
      r: "3"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "6",
      cy: "12",
      r: "3"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "18",
      cy: "19",
      r: "3"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "8.59",
      y1: "13.51",
      x2: "15.42",
      y2: "17.49"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "15.41",
      y1: "6.51",
      x2: "8.59",
      y2: "10.49"
    })),
    user: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "7",
      r: "4"
    })),
    bell: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M13.73 21a2 2 0 01-3.46 0"
    })),
    tag: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "7",
      y1: "7",
      x2: "7.01",
      y2: "7"
    })),
    building: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("rect", {
      x: "3",
      y: "3",
      width: "18",
      height: "18",
      rx: "2"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M9 3v18"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M3 9h18"
    })),
    arrowR: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("line", {
      x1: "5",
      y1: "12",
      x2: "19",
      y2: "12"
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "12 5 19 12 12 19"
    })),
    trash: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polyline", {
      points: "3 6 5 6 21 6"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M10 11v6"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M14 11v6"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"
    })),
    star: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("polygon", {
      points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
    })),
    help: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "12",
      r: "10"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "17",
      x2: "12.01",
      y2: "17"
    })),
    lock: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("rect", {
      x: "3",
      y: "11",
      width: "18",
      height: "11",
      rx: "2",
      ry: "2"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M7 11V7a5 5 0 0110 0v4"
    })),
    edit: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
    })),
    calendar: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("rect", {
      x: "3",
      y: "4",
      width: "18",
      height: "18",
      rx: "2",
      ry: "2"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "16",
      y1: "2",
      x2: "16",
      y2: "6"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "8",
      y1: "2",
      x2: "8",
      y2: "6"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "3",
      y1: "10",
      x2: "21",
      y2: "10"
    })),
    alert: /*#__PURE__*/React.createElement("svg", _extends({}, props, {
      style: s
    }), /*#__PURE__*/React.createElement("path", {
      d: "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "9",
      x2: "12",
      y2: "13"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "12",
      y1: "17",
      x2: "12.01",
      y2: "17"
    }))
  };
  return icons[name] || /*#__PURE__*/React.createElement("svg", _extends({}, props, {
    style: s
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "10"
  }));
};

const fmt$ = n => `$${n.toFixed(2)}`;

const fmtMi = n => `${n.toFixed(1)} mi`;

const fmtDate = d => {
  const dt = new Date(d + 'T12:00:00');
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
};

const shortAddr = a => a.split(',')[0];

function AddChoiceModal({
  accent,
  onTrack,
  onManual,
  onClose
}) {
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClose,
    style: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,0.45)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'flex-end',
      fontFamily: 'Inter,-apple-system,sans-serif'
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      width: '100%',
      background: 'var(--card, white)',
      borderRadius: '20px 20px 0 0',
      padding: '14px 20px 44px',
      boxShadow: '0 -4px 30px rgba(0,0,0,0.15)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 4,
      background: 'var(--border, #E5E5EA)',
      borderRadius: 2,
      margin: '0 auto 20px'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 17,
      fontWeight: 800,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 6,
      textAlign: 'center'
    }
  }, "Log a Trip"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: 'var(--muted, #8E8E93)',
      textAlign: 'center',
      marginBottom: 24
    }
  }, "How would you like to record it?"), /*#__PURE__*/React.createElement("button", {
    onClick: onTrack,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: 'none',
      background: `linear-gradient(135deg, ${accent} 0%, #34C759 100%)`,
      color: 'white',
      fontSize: 16,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit',
      marginBottom: 12,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      boxShadow: `0 4px 16px ${accent}44`
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "white",
    strokeWidth: "2.5",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("polygon", {
    points: "3 11 22 2 13 21 11 13 3 11"
  })), "GPS Track \u2014 Start Now"), /*#__PURE__*/React.createElement("button", {
    onClick: onManual,
    style: {
      width: '100%',
      padding: '16px',
      borderRadius: 14,
      border: `1.5px solid ${accent}`,
      background: 'none',
      color: accent,
      fontSize: 16,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'inherit',
      marginBottom: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
  })), "Log Manually"), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      width: '100%',
      padding: '12px',
      borderRadius: 14,
      border: 'none',
      background: 'none',
      color: 'var(--muted, #8E8E93)',
      fontSize: 14,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cancel")));
}

function TabBar({
  active,
  onTab,
  accent
}) {
  const tabs = [{
    id: 'home',
    icon: 'home',
    label: 'Home'
  }, {
    id: 'trips',
    icon: 'list',
    label: 'Trips'
  }, {
    id: 'add',
    icon: 'plus',
    label: '',
    isAdd: true
  }, {
    id: 'reports',
    icon: 'report',
    label: 'Reports'
  }, {
    id: 'settings',
    icon: 'settings',
    label: 'More'
  }];
  return /*#__PURE__*/React.createElement("div", {className:"mobile-nav",
    style: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      minHeight: 70,
      height: 'calc(70px + env(safe-area-inset-bottom, 0px))',
      background: 'var(--card, white)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderTop: '0.5px solid var(--border, rgba(0,0,0,0.1))',
      display: 'flex',
      alignItems: 'flex-start',
      paddingTop: 10,
      paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))',
      boxSizing: 'border-box',
      zIndex: 100
    }
  }, tabs.map(tab => /*#__PURE__*/React.createElement("button", {
    key: tab.id,
    'aria-label':tab.isAdd?'Add trip':tab.label,
    onClick: () => onTab(tab.id),
    style: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 3,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 0,
      outline: 'none'
    }
  }, tab.isAdd ? /*#__PURE__*/React.createElement("div", {
    style: {
      width: 48,
      height: 48,
      borderRadius: 14,
      background: accent,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `0 4px 16px ${accent}55`,
      marginTop: -8
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "plus",
    size: 24,
    color: "white",
    strokeWidth: 2.5
  })) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Icon, {
    name: tab.icon,
    size: 22,
    color: active === tab.id ? accent : '#8E8E93',
    strokeWidth: active === tab.id ? 2.2 : 1.8
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      fontWeight: active === tab.id ? 600 : 400,
      color: active === tab.id ? accent : '#8E8E93',
      letterSpacing: 0.1
    }
  }, tab.label)))));
}

function CatPill({
  cat,
  small
}) {
  const c = CAT_COLORS[cat] || CAT_COLORS.Personal;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      background: c.light,
      color: c.text,
      padding: small ? '2px 8px' : '3px 10px',
      borderRadius: 20,
      fontSize: small ? 10 : 11,
      fontWeight: 600,
      letterSpacing: 0.2,
      whiteSpace: 'nowrap'
    }
  }, cat);
}

function SwipeableRow({
  onDelete,
  children
}) {
  const [offsetX, setOffsetX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const startX = useRef(null);
  const DELETE_THRESHOLD = 80;
  const MAX_SWIPE = 90;
  const onTouchStart = e => {
    startX.current = e.touches[0].clientX;
    setSwiping(false);
  };
  const onTouchMove = e => {
    if (startX.current === null) return;
    const dx = startX.current - e.touches[0].clientX;
    if (dx > 0) {
      setSwiping(true);
      setOffsetX(Math.min(dx, MAX_SWIPE));
    }
  };
  const onTouchEnd = () => {
    if (offsetX < DELETE_THRESHOLD) {
      setOffsetX(0);
    } else {
      setOffsetX(MAX_SWIPE);
    }
    startX.current = null;
  };
  const reset = () => setOffsetX(0);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      right: 0,
      top: 0,
      bottom: 0,
      width: MAX_SWIPE,
      background: '#FF3B30',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer'
    },
    onClick: () => {
      reset();
      onDelete();
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 4
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "trash",
    size: 20,
    color: "white",
    strokeWidth: 2
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: 'white',
      fontWeight: 700
    }
  }, "Delete"))), /*#__PURE__*/React.createElement("div", {
    onTouchStart: onTouchStart,
    onTouchMove: onTouchMove,
    onTouchEnd: onTouchEnd,
    style: {
      transform: `translateX(-${offsetX}px)`,
      transition: swiping ? 'none' : 'transform 0.25s ease',
      position: 'relative',
      zIndex: 1,
      background: 'var(--card, white)'
    }
  }, children));
}

function TripRow({
  trip,
  accent,
  onPress
}) {
  const ded = deduction(trip.miles, trip.category, trip.date);
  const c = CAT_COLORS[trip.category];
  const bizInfo = trip.entity && BUSINESS_INFO[trip.entity] ? BUSINESS_INFO[trip.entity] : null;
  return /*#__PURE__*/React.createElement("button", {
    onClick: onPress,
    style: {
      display: 'flex',
      alignItems: 'center',
      padding: '13px 16px',
      background: 'var(--card, white)',
      border: 'none',
      width: '100%',
      cursor: 'pointer',
      borderBottom: '0.5px solid #F0F0F5',
      textAlign: 'left',
      outline: 'none'
    },
    onTouchStart: e => e.currentTarget.style.background = '#F5F5F7',
    onTouchEnd: e => e.currentTarget.style.background = 'var(--card, white)'
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 42,
      height: 42,
      borderRadius: 12,
      background: c.light,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 13,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "car",
    size: 20,
    color: c.text
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: 'var(--ink, #1a1a1a)',
      marginBottom: 3
    }
  }, fmtMi(Number(trip.miles))), React.createElement('div',{style:{fontSize:12,color:'var(--ink-secondary)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',marginBottom:3}}, [trip.from,trip.to].filter(Boolean).map(shortAddr).join(' → ')||'Route not recorded'), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 5,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(CatPill, {
    cat: trip.category,
    small: true
  }), bizInfo && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 600,
      color: bizInfo.color
    }
  }, "\xB7 ", trip.entity), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: 'var(--muted, #8E8E93)'
    }
  }, "\xB7 ", fmtDate(trip.date)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      flexShrink: 0,
      marginLeft: 8
    }
  }, ded > 0 ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: '#34C759'
    }
  }, fmt$(ded)) : /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--muted, #8E8E93)'
    }
  }, fmtMi(trip.miles)), /*#__PURE__*/React.createElement(Icon, {
    name: "chevronR",
    size: 14,
    color: "#C7C7CC"
  })));
}
export { _extends, useState, useEffect, useRef, useCallback, CAT_COLORS, BUSINESS_INFO_DEFAULTS, BUSINESS_INFO, saveBizDB, businessOf, DEFAULT_PREFS, loadPrefs, savePrefs, PrefsContext, aiSuggest, VAGUE_TERMS, irsCheck, MapPreview, getCurrentAddress, SAMPLE_TRIPS, haversine, PARTNERS, Icon, fmt$, fmtMi, fmtDate, shortAddr, AddChoiceModal, TabBar, CatPill, SwipeableRow, TripRow };
