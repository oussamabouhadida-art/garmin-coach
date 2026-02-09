/* ============================================
   GarminCoach — Sample Data & Athlete Profile
   Simulated Garmin data for a 41yo male, 102kg, 194cm
   CrossFit 4x/week, Running 2x/week, Cycling & Swimming
   ============================================ */

const DEFAULT_PROFILE = {
  name: 'Marc Dupont',
  age: 41,
  weight: 102,
  height: 194,
  restingHR: 58,
  maxHR: 179,
  ftp: 220,
  easyRunPace: '5:45',
  sports: ['crossfit', 'running', 'cycling', 'swimming'],
  goal: 'half-marathon',
  experience: 'intermediate',
  weeklyHours: 10,
  vo2max: 46,
  trainingStatus: 'Productive',
  bodyBattery: 72,
  stressLevel: 28,
  sleepScore: 85,
};

function loadProfile() {
  const saved = localStorage.getItem('garmincoach_profile');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) { /* fallback */ }
  }
  return { ...DEFAULT_PROFILE };
}

function saveProfile(profile) {
  localStorage.setItem('garmincoach_profile', JSON.stringify(profile));
}

// HR Zones based on max HR (Karvonen method simplified)
function getHRZones(profile) {
  const max = profile.maxHR;
  const rest = profile.restingHR;
  return {
    zone1: { name: 'Zone 1 — Recovery', min: rest, max: Math.round(rest + (max - rest) * 0.6), color: '#94A3B8' },
    zone2: { name: 'Zone 2 — Aerobic', min: Math.round(rest + (max - rest) * 0.6), max: Math.round(rest + (max - rest) * 0.7), color: '#3B82F6' },
    zone3: { name: 'Zone 3 — Tempo', min: Math.round(rest + (max - rest) * 0.7), max: Math.round(rest + (max - rest) * 0.8), color: '#10B981' },
    zone4: { name: 'Zone 4 — Threshold', min: Math.round(rest + (max - rest) * 0.8), max: Math.round(rest + (max - rest) * 0.9), color: '#F59E0B' },
    zone5: { name: 'Zone 5 — Max Effort', min: Math.round(rest + (max - rest) * 0.9), max: max, color: '#EF4444' },
  };
}

// Generate 4 weeks of simulated activity data
function generateActivityHistory(profile) {
  const activities = [];
  const today = new Date();
  const sportIcons = {
    crossfit: '🏋️',
    running: '🏃',
    cycling: '🚴',
    swimming: '🏊',
  };

  // Weekly pattern: Mon=CF, Tue=Run, Wed=CF, Thu=Run, Fri=CF, Sat=Bike/Swim, Sun=Rest/CF
  const weeklyPattern = [
    { sport: 'crossfit', name: 'CrossFit WoD' },
    { sport: 'running', name: 'Easy Run' },
    { sport: 'crossfit', name: 'CrossFit Strength' },
    { sport: 'running', name: 'Tempo Run' },
    { sport: 'crossfit', name: 'CrossFit Metcon' },
    { sport: 'cycling', name: 'Home Trainer Session' },
    { sport: 'crossfit', name: 'CrossFit Open Gym' }, // sometimes rest
  ];

  // Variation pool for each sport
  const crossfitNames = [
    'CrossFit WoD — Fran', 'CrossFit WoD — Grace', 'CrossFit Strength Day',
    'CrossFit Metcon', 'CrossFit EMOM Session', 'CrossFit AMRAP 20',
    'Olympic Lifting Session', 'CrossFit Hero WoD', 'CrossFit Chipper',
    'CrossFit Gymnastics + WoD',
  ];
  const runningNames = [
    'Easy Run', 'Tempo Run', 'Interval Training', 'Long Run',
    'Recovery Jog', 'Fartlek Session', 'Hill Repeats',
  ];
  const cyclingNames = [
    'Home Trainer — Endurance', 'Home Trainer — Intervals',
    'Road Ride', 'Home Trainer — Sweet Spot', 'Recovery Spin',
  ];
  const swimmingNames = [
    'Pool — Endurance', 'Pool — Intervals', 'Pool — Technique',
    'Open Water Swim',
  ];

  for (let week = 3; week >= 0; week--) {
    for (let day = 0; day < 7; day++) {
      const date = new Date(today);
      date.setDate(today.getDate() - (week * 7 + (6 - day)));

      // Some randomness: skip ~15% of sessions
      if (Math.random() < 0.15 && day !== 0 && day !== 2) continue;

      // Sunday sometimes is rest
      if (day === 6 && Math.random() < 0.5) continue;

      // Saturday alternate between cycling and swimming
      let pattern = weeklyPattern[day];
      if (day === 5 && Math.random() < 0.35) {
        pattern = { sport: 'swimming', name: 'Pool Session' };
      }

      let activityName;
      switch (pattern.sport) {
        case 'crossfit':
          activityName = crossfitNames[Math.floor(Math.random() * crossfitNames.length)];
          break;
        case 'running':
          activityName = runningNames[Math.floor(Math.random() * runningNames.length)];
          break;
        case 'cycling':
          activityName = cyclingNames[Math.floor(Math.random() * cyclingNames.length)];
          break;
        case 'swimming':
          activityName = swimmingNames[Math.floor(Math.random() * swimmingNames.length)];
          break;
      }

      const activity = generateActivityData(pattern.sport, activityName, date, profile);
      activities.push(activity);
    }
  }

  return activities.sort((a, b) => b.date - a.date);
}

function generateActivityData(sport, name, date, profile) {
  const base = {
    id: Math.random().toString(36).substr(2, 9),
    sport,
    name,
    date: new Date(date),
    icon: { crossfit: '🏋️', running: '🏃', cycling: '🚴', swimming: '🏊' }[sport],
  };

  switch (sport) {
    case 'crossfit': {
      const duration = 45 + Math.floor(Math.random() * 30); // 45-75 min
      const avgHR = 140 + Math.floor(Math.random() * 20);
      const maxHR = avgHR + 15 + Math.floor(Math.random() * 15);
      const calories = Math.round(duration * (8 + Math.random() * 4) * (profile.weight / 80));
      return {
        ...base,
        duration,
        avgHR,
        maxHR: Math.min(maxHR, profile.maxHR),
        calories,
        distance: null,
        pace: null,
        power: null,
        trainingEffect: (3 + Math.random() * 1.5).toFixed(1),
        hrZones: generateHRZoneMinutes(duration, 'crossfit'),
      };
    }
    case 'running': {
      const isLong = name.includes('Long');
      const isTempo = name.includes('Tempo') || name.includes('Interval') || name.includes('Fartlek') || name.includes('Hill');
      const duration = isLong ? 70 + Math.floor(Math.random() * 20) : 35 + Math.floor(Math.random() * 25);
      const basePace = 5.75; // 5:45 min/km in decimal
      const pace = isLong ? basePace + 0.2 : isTempo ? basePace - 0.5 : basePace;
      const distance = (duration / pace).toFixed(1);
      const avgHR = isTempo ? 155 + Math.floor(Math.random() * 10) : 138 + Math.floor(Math.random() * 12);
      const maxHR = avgHR + 10 + Math.floor(Math.random() * 10);
      const calories = Math.round(duration * (10 + Math.random() * 2) * (profile.weight / 80));
      return {
        ...base,
        duration,
        avgHR,
        maxHR: Math.min(maxHR, profile.maxHR),
        calories,
        distance: parseFloat(distance),
        pace: formatPace(pace + (Math.random() - 0.5) * 0.3),
        power: null,
        trainingEffect: isTempo ? (3.5 + Math.random()).toFixed(1) : (2.5 + Math.random()).toFixed(1),
        hrZones: generateHRZoneMinutes(duration, isTempo ? 'tempo-run' : 'easy-run'),
      };
    }
    case 'cycling': {
      const isInterval = name.includes('Interval') || name.includes('Sweet Spot');
      const duration = 50 + Math.floor(Math.random() * 40); // 50-90 min
      const avgPower = isInterval ? Math.round(profile.ftp * (0.8 + Math.random() * 0.15)) : Math.round(profile.ftp * (0.6 + Math.random() * 0.1));
      const avgHR = isInterval ? 148 + Math.floor(Math.random() * 12) : 130 + Math.floor(Math.random() * 10);
      const maxHR = avgHR + 12 + Math.floor(Math.random() * 10);
      const speed = 28 + Math.random() * 6; // km/h
      const distance = ((duration / 60) * speed).toFixed(1);
      const calories = Math.round(duration * (7 + Math.random() * 3) * (profile.weight / 80));
      return {
        ...base,
        duration,
        avgHR,
        maxHR: Math.min(maxHR, profile.maxHR),
        calories,
        distance: parseFloat(distance),
        pace: null,
        power: avgPower,
        avgSpeed: speed.toFixed(1),
        trainingEffect: isInterval ? (3.5 + Math.random()).toFixed(1) : (2.5 + Math.random()).toFixed(1),
        hrZones: generateHRZoneMinutes(duration, isInterval ? 'interval-bike' : 'endurance-bike'),
      };
    }
    case 'swimming': {
      const duration = 40 + Math.floor(Math.random() * 25); // 40-65 min
      const distance = Math.round((duration / 50) * 1000 * (0.9 + Math.random() * 0.3)); // ~1.5-2.5km
      const avgHR = 135 + Math.floor(Math.random() * 15);
      const maxHR = avgHR + 10 + Math.floor(Math.random() * 10);
      const calories = Math.round(duration * (8 + Math.random() * 3) * (profile.weight / 80));
      return {
        ...base,
        duration,
        avgHR,
        maxHR: Math.min(maxHR, profile.maxHR),
        calories,
        distance: distance / 1000,
        pace: formatSwimPace(duration, distance),
        power: null,
        trainingEffect: (2.5 + Math.random() * 1.5).toFixed(1),
        hrZones: generateHRZoneMinutes(duration, 'swimming'),
      };
    }
  }
}

function generateHRZoneMinutes(totalMinutes, type) {
  const distributions = {
    'crossfit':       { z1: 0.10, z2: 0.15, z3: 0.25, z4: 0.35, z5: 0.15 },
    'easy-run':       { z1: 0.15, z2: 0.50, z3: 0.25, z4: 0.08, z5: 0.02 },
    'tempo-run':      { z1: 0.05, z2: 0.15, z3: 0.30, z4: 0.40, z5: 0.10 },
    'endurance-bike': { z1: 0.10, z2: 0.55, z3: 0.25, z4: 0.08, z5: 0.02 },
    'interval-bike':  { z1: 0.05, z2: 0.15, z3: 0.30, z4: 0.35, z5: 0.15 },
    'swimming':       { z1: 0.10, z2: 0.40, z3: 0.30, z4: 0.15, z5: 0.05 },
  };

  const dist = distributions[type] || distributions['easy-run'];
  return {
    zone1: Math.round(totalMinutes * dist.z1),
    zone2: Math.round(totalMinutes * dist.z2),
    zone3: Math.round(totalMinutes * dist.z3),
    zone4: Math.round(totalMinutes * dist.z4),
    zone5: Math.round(totalMinutes * dist.z5),
  };
}

function formatPace(decimalPace) {
  const minutes = Math.floor(decimalPace);
  const seconds = Math.round((decimalPace - minutes) * 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')} /km`;
}

function formatSwimPace(durationMin, distanceMeters) {
  if (!distanceMeters) return 'N/A';
  const per100 = (durationMin / (distanceMeters / 100));
  const min = Math.floor(per100);
  const sec = Math.round((per100 - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')} /100m`;
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes}min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

// Training load estimation (TSS-like simplified)
function estimateTrainingLoad(activities) {
  return activities.reduce((sum, a) => {
    const intensityFactor = a.avgHR ? a.avgHR / 160 : 1;
    return sum + (a.duration * intensityFactor * intensityFactor);
  }, 0);
}
