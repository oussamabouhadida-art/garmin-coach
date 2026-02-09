/* ============================================
   GarminCoach — Workout Generator Engine
   Generates personalized WoDs, running sessions,
   cycling workouts, and swimming sets
   ============================================ */

const WorkoutGenerator = {
  generate(config, profile) {
    const { type, duration, intensity, equipment, focus } = config;
    const actualType = type === 'auto' ? this.getScheduledType() : type;

    switch (actualType) {
      case 'crossfit': return this.generateCrossFit(duration, intensity, equipment, focus, profile);
      case 'weightlifting': return this.generateWeightlifting(duration, intensity, equipment, focus, profile);
      case 'running': return this.generateRunning(duration, intensity, profile);
      case 'cycling': return this.generateCycling(duration, intensity, profile);
      case 'swimming': return this.generateSwimming(duration, intensity, profile);
      case 'hiit': return this.generateHIIT(duration, intensity, equipment, profile);
      default: return this.generateCrossFit(duration, intensity, equipment, focus, profile);
    }
  },

  getScheduledType() {
    const day = new Date().getDay(); // 0=Sun, 1=Mon...
    const schedule = {
      0: 'crossfit', // Sunday: light CF or rest
      1: 'crossfit',
      2: 'running',
      3: 'crossfit',
      4: 'running',
      5: 'crossfit',
      6: 'cycling',
    };
    return schedule[day];
  },

  // ── CrossFit WoD Generator ────────────────────────
  generateCrossFit(duration, intensity, equipment, focus, profile) {
    const warmup = this.cfWarmup(focus);
    const strength = this.cfStrength(focus, intensity, profile);
    const wod = this.cfWoD(duration, intensity, equipment, focus, profile);
    const cooldown = this.cfCooldown();

    const targetHR = this.getTargetHR(intensity, profile);

    return {
      type: 'crossfit',
      title: wod.title,
      duration,
      intensity,
      targetHR,
      sections: [
        { name: 'Warm-Up', time: '10 min', blocks: [warmup] },
        { name: 'Strength / Skill', time: `${Math.min(20, Math.round(duration * 0.3))} min`, blocks: [strength] },
        { name: 'WoD', time: `${Math.round(duration * 0.4)} min`, blocks: [wod] },
        { name: 'Cool-Down', time: '5–10 min', blocks: [cooldown] },
      ],
      notes: this.generateNotes('crossfit', intensity, profile),
    };
  },

  cfWarmup(focus) {
    const warmups = [
      {
        title: 'General Warm-Up',
        items: ['400m Row or 2 min Jump Rope', '10 Inchworms', '10 Air Squats', '10 Push-Ups', '10 Ring Rows', 'PVC Pass-Throughs x 15', 'Hip Circles x 10 each side'],
      },
      {
        title: 'Dynamic Warm-Up',
        items: ['200m Jog', '10 Leg Swings each side', '10 Walking Lunges', '10 Scap Pull-Ups', 'Banded Shoulder Distraction x 30s each', '5 Slow Burpees', 'Samson Stretch x 30s each side'],
      },
      {
        title: 'Barbell Warm-Up Complex',
        items: ['500m Bike', '5 Deadlifts (empty bar)', '5 Hang Power Cleans', '5 Front Squats', '5 Push Press', '5 Back Squats', 'Repeat x 2 rounds adding weight'],
      },
    ];

    if (focus === 'upper') {
      return {
        title: 'Upper Body Warm-Up',
        items: ['2 min Bike or Row', 'Banded Pull-Aparts x 20', 'PVC Pass-Throughs x 15', 'Scap Push-Ups x 10', 'Empty Bar Press x 10', 'Ring Rows x 10', 'Wrist Circles & Stretches'],
      };
    }
    if (focus === 'lower') {
      return {
        title: 'Lower Body Warm-Up',
        items: ['400m Run', 'Cossack Squats x 8 each', 'Banded Monster Walks x 20', 'Glute Bridges x 15', 'Air Squats x 15', 'Ankle Mobility 1 min each', 'Leg Swings x 10 each'],
      };
    }

    return warmups[Math.floor(Math.random() * warmups.length)];
  },

  cfStrength(focus, intensity, profile) {
    const strengths = {
      upper: [
        { title: 'Strict Press — 5x5', items: ['Work up to 70-80% 1RM', '5 sets of 5 reps', 'Rest 2 min between sets', 'Superset: 10 Strict Ring Dips between sets'] },
        { title: 'Bench Press + Bent Over Row', items: ['Bench Press: 4x6 @ 75%', 'Barbell Row: 4x8', 'Rest 90s between sets', 'Focus on controlled tempo 3-1-1'] },
      ],
      lower: [
        { title: 'Back Squat — 5x3', items: ['Build to 80-85% 1RM', '5 sets of 3 reps', 'Rest 2.5 min between sets', 'Tempo: 3 sec descent, explosive up'] },
        { title: 'Deadlift + Front Squat', items: ['Deadlift: 5x3 @ 80%', 'Front Squat: 3x5 @ 70%', 'Rest 2 min between sets', 'Focus on bracing and positioning'] },
      ],
      olympic: [
        { title: 'Clean & Jerk Complex', items: ['1 Hang Power Clean + 1 Squat Clean + 1 Jerk', 'Build over 6 sets', 'Start at 60%, end at 80-85%', 'Rest 2 min between sets'] },
        { title: 'Snatch Practice', items: ['Snatch Pulls x 3', 'Hang Snatch x 2', 'Full Snatch x 1', 'Build over 5 sets to working weight', 'Focus on speed under the bar'] },
      ],
      gymnastics: [
        { title: 'Gymnastics Skill Work', items: ['Kipping Pull-Up practice x 5 sets', 'Handstand Hold: 4 x 30s against wall', 'Toes-to-Bar: 3 x 8-10', 'Muscle-Up progressions: 5 x 3'] },
        { title: 'Bodyweight Strength', items: ['Strict Pull-Ups: 5 x max reps', 'Ring Dips: 4 x 8', 'L-Sit Hold: 4 x 20s', 'Pistol Squat practice: 3 x 5 each leg'] },
      ],
      core: [
        { title: 'Core & Midline Stability', items: ['GHD Sit-Ups: 4 x 15', 'Weighted Plank: 4 x 45s', 'Toes-to-Bar: 3 x 10', 'Single-Arm Farmer Carry: 3 x 40m each side', 'Hollow Body Hold: 3 x 30s'] },
      ],
      none: [
        { title: 'Back Squat — 5x5', items: ['Build to 72-78% 1RM', '5 sets of 5 reps', 'Rest 2 min between sets', 'Focus on depth and drive'] },
        { title: 'Push Press + Weighted Pull-Ups', items: ['Push Press: 5x3 @ 80%', 'Weighted Pull-Ups: 5x3-5', 'Alternate exercises', 'Rest 90s between sets'] },
      ],
    };

    const focusKey = focus && strengths[focus] ? focus : 'none';
    const options = strengths[focusKey];
    return options[Math.floor(Math.random() * options.length)];
  },

  cfWoD(duration, intensity, equipment, focus, profile) {
    const wodTime = Math.round(duration * 0.4);

    const wods = [
      {
        title: 'AMRAP ' + wodTime + ' min',
        items: ['5 Power Cleans @ 60kg', '10 Box Jumps (24")', '15 Wall Balls (9kg)', '200m Run'],
      },
      {
        title: '"DT" — 5 Rounds for Time',
        items: ['12 Deadlifts @ 70kg', '9 Hang Power Cleans @ 70kg', '6 Push Jerks @ 70kg', `Time Cap: ${wodTime} min`],
      },
      {
        title: 'EMOM ' + wodTime + ' min (alternating)',
        items: ['Min 1: 12 Cal Row', 'Min 2: 10 Thrusters @ 43kg', 'Min 3: 8 Chest-to-Bar Pull-Ups', 'Min 4: 15 Burpees over Rower'],
      },
      {
        title: 'For Time',
        items: ['21-15-9:', 'Thrusters @ 43kg', 'Pull-Ups', 'Then 9-15-21:', 'Calories on Bike', 'Push-Ups', `Time Cap: ${wodTime} min`],
      },
      {
        title: 'Chipper',
        items: ['50 Double-Unders', '40 KB Swings @ 24kg', '30 Box Jumps (24")', '20 Overhead Squats @ 43kg', '10 Muscle-Ups (or 20 Pull-Ups)', `Time Cap: ${wodTime} min`],
      },
      {
        title: 'Tabata — 8 Rounds (4 min x 4 stations)',
        items: ['Station 1: Air Squats', 'Station 2: Push-Ups', 'Station 3: Sit-Ups', 'Station 4: Burpees', '20s work / 10s rest', '1 min rest between stations'],
      },
      {
        title: '3 RFT (Rounds for Time)',
        items: ['400m Run', '15 Deadlifts @ 80kg', '12 Hang Power Cleans @ 50kg', '9 Front Squats @ 50kg', `Time Cap: ${wodTime} min`],
      },
      {
        title: 'Partner WoD (or solo — halve reps)',
        items: ['100 Cal Row (split)', '80 Wall Balls @ 9kg', '60 Toes-to-Bar', '40 Clean & Jerks @ 50kg', '20 Rope Climbs (or 40 Strict Pull-Ups)', `Time Cap: ${wodTime} min`],
      },
    ];

    // Adjust intensity
    if (intensity === 'easy') {
      return {
        title: 'Active Recovery WoD',
        items: ['3 Rounds — NOT for time:', '400m Easy Row', '10 Air Squats', '10 Push-Ups', '10 Ring Rows', '1 min Plank', 'Focus on movement quality, not speed'],
      };
    }

    if (intensity === 'competition') {
      return {
        title: 'Competition Prep — "The Qualifier"',
        items: ['For Time:', '30 Muscle-Ups (or 60 Pull-Ups)', '60 Squat Cleans @ 60kg', '30 Handstand Push-Ups', '60 Cal Assault Bike', `Time Cap: ${wodTime} min`, 'Scale as needed — record score'],
      };
    }

    return wods[Math.floor(Math.random() * wods.length)];
  },

  cfCooldown() {
    return {
      title: 'Cool-Down',
      items: ['500m Easy Row or Bike', 'Foam Roll: Quads, Lats, T-Spine — 1 min each', 'Pigeon Stretch x 1 min each side', 'Couch Stretch x 1 min each side', 'Child\'s Pose x 1 min', 'Deep breathing: 2 min'],
    };
  },

  // ── Weightlifting Generator ────────────────────────
  generateWeightlifting(duration, intensity, equipment, focus, profile) {
    const warmup = {
      title: 'Barbell Warm-Up',
      items: ['5 min Bike or Row', 'PVC/Empty Bar Complex: 5 Deadlifts, 5 Hang Cleans, 5 Front Squats, 5 Push Press, 5 Overhead Squats', 'Repeat x 2 adding weight', 'Banded Shoulder Activation x 15', 'Wrist & Ankle Mobility x 2 min'],
    };

    const programs = [
      {
        title: 'Olympic Lifting — Snatch Focus',
        blocks: [
          { title: 'Snatch Complex', items: ['2 Hang Snatch + 1 Squat Snatch', 'Build to 75-85% over 6 sets', 'Rest 2 min between sets'] },
          { title: 'Snatch Pull', items: ['3x3 @ 90-100% of snatch', 'Focus on extension and speed'] },
          { title: 'Overhead Squat', items: ['4x3 @ 75-80%', 'Tempo: 3 sec descent', 'Rest 90s between sets'] },
          { title: 'Accessory', items: ['Snatch Grip Deadlift: 3x5', 'Strict Press: 3x8', 'Pendlay Row: 3x8'] },
        ],
      },
      {
        title: 'Olympic Lifting — Clean & Jerk Focus',
        blocks: [
          { title: 'Clean Complex', items: ['1 Power Clean + 1 Squat Clean + 1 Front Squat', 'Build to 80-85% over 6 sets', 'Rest 2 min between sets'] },
          { title: 'Jerk from Rack', items: ['5x2 @ 75-85%', 'Focus on dip and drive', 'Alternate split and power jerk'] },
          { title: 'Clean Pull', items: ['3x3 @ 95-105% of clean', 'Controlled pull, fast extension'] },
          { title: 'Accessory', items: ['Back Squat: 3x5 @ 75%', 'RDL: 3x8', 'Plank Hold: 3x45s'] },
        ],
      },
      {
        title: 'Strength Cycle — Squat & Press',
        blocks: [
          { title: 'Back Squat', items: ['5-5-3-3-1 (pyramid up)', 'Target 85-95% on singles', 'Rest 2-3 min between heavy sets'] },
          { title: 'Strict Press', items: ['5x5 @ 72-78%', 'Rest 2 min', 'If last set > 5 reps, increase weight next session'] },
          { title: 'Superset Accessory', items: ['A1: Bulgarian Split Squats 3x8 each', 'A2: Dumbbell Rows 3x10 each', 'B1: GHD Hip Extension 3x12', 'B2: Barbell Curl 3x10'] },
        ],
      },
    ];

    const selected = programs[Math.floor(Math.random() * programs.length)];
    const targetHR = this.getTargetHR(intensity, profile);

    return {
      type: 'weightlifting',
      title: selected.title,
      duration,
      intensity,
      targetHR,
      sections: [
        { name: 'Warm-Up', time: '12 min', blocks: [warmup] },
        ...selected.blocks.map((b, i) => ({
          name: i === 0 ? 'Main Lift' : i === selected.blocks.length - 1 ? 'Accessory' : 'Secondary Lift',
          time: `${Math.round((duration - 17) / selected.blocks.length)} min`,
          blocks: [b],
        })),
        { name: 'Cool-Down', time: '5 min', blocks: [this.cfCooldown()] },
      ],
      notes: this.generateNotes('weightlifting', intensity, profile),
    };
  },

  // ── Running Session Generator ────────────────────────
  generateRunning(duration, intensity, profile) {
    const warmup = {
      title: 'Running Warm-Up',
      items: ['5 min easy jog', 'Leg Swings: 10 each direction', 'High Knees x 30m', 'Butt Kicks x 30m', 'A-Skips x 30m', 'Strides: 4 x 80m at increasing pace'],
    };

    const cooldown = {
      title: 'Cool-Down',
      items: ['5 min easy jog', 'Walking Lunges x 10', 'Calf Stretch 1 min each', 'Quad Stretch 1 min each', 'Hip Flexor Stretch 1 min each'],
    };

    let mainSession;
    const easyPace = profile.easyRunPace || '5:45';
    const tempoPace = paceAdjust(easyPace, -40); // 40 sec/km faster
    const intervalPace = paceAdjust(easyPace, -60); // 60 sec/km faster
    const longPace = paceAdjust(easyPace, 15); // 15 sec/km slower

    if (intensity === 'easy') {
      mainSession = {
        title: `Easy Run — ${duration - 10} min`,
        items: [`Run at easy pace: ${easyPace} /km`, 'Keep heart rate in Zone 2 (130-145 bpm)', 'Nasal breathing if possible', 'Focus on relaxed form', `Estimated distance: ${((duration - 10) / parsePace(easyPace)).toFixed(1)} km`],
      };
    } else if (intensity === 'moderate') {
      const options = [
        {
          title: `Tempo Run — ${duration - 10} min`,
          items: ['10 min easy pace', `${duration - 30} min at tempo: ${tempoPace} /km`, '10 min easy cool-down', `Target HR: Zone 3-4 (150-165 bpm)`, `Estimated distance: ${((duration - 10) / (parsePace(easyPace) * 0.85)).toFixed(1)} km`],
        },
        {
          title: 'Fartlek Session',
          items: ['10 min easy warm-up', `Repeat ${Math.floor((duration - 20) / 5)} times:`, '2 min hard (interval pace)', '3 min easy recovery', '5 min easy cool-down', `Hard pace: ${intervalPace} /km`],
        },
        {
          title: 'Progressive Run',
          items: [`Total time: ${duration - 10} min`, `Start at easy pace: ${easyPace} /km`, 'Drop 10 sec/km every 10 min', `Finish at tempo pace: ${tempoPace} /km`, 'Build effort gradually'],
        },
      ];
      mainSession = options[Math.floor(Math.random() * options.length)];
    } else if (intensity === 'hard') {
      const options = [
        {
          title: 'Interval Session — 800m Repeats',
          items: ['10 min warm-up jog', `6-8 x 800m at ${intervalPace} /km`, '400m recovery jog between reps', '10 min cool-down jog', 'Target HR: Zone 4-5 during intervals'],
        },
        {
          title: 'Hill Repeats',
          items: ['15 min easy warm-up', '8-10 x 200m hill sprints (6-8% grade)', 'Jog down recovery', '10 min cool-down jog', 'Focus: powerful arm drive and knee lift'],
        },
        {
          title: 'Threshold Intervals',
          items: ['10 min warm-up', `4 x ${Math.round((duration - 25) / 4)} min at ${tempoPace} /km`, '2 min jog recovery between reps', '5 min cool-down', 'Target HR: Zone 4 (160-170 bpm)'],
        },
      ];
      mainSession = options[Math.floor(Math.random() * options.length)];
    } else {
      mainSession = {
        title: 'Race Pace Simulation',
        items: ['15 min progressive warm-up', `${duration - 25} min at half-marathon goal pace: ${tempoPace} /km`, '10 min cool-down', 'Practice fueling strategy', 'Maintain consistent split times'],
      };
    }

    const targetHR = this.getTargetHR(intensity, profile);

    return {
      type: 'running',
      title: mainSession.title,
      duration,
      intensity,
      targetHR,
      sections: [
        { name: 'Warm-Up', time: '10 min', blocks: [warmup] },
        { name: 'Main Session', time: `${duration - 20} min`, blocks: [mainSession] },
        { name: 'Cool-Down', time: '10 min', blocks: [cooldown] },
      ],
      notes: this.generateNotes('running', intensity, profile),
    };
  },

  // ── Cycling Session Generator ────────────────────────
  generateCycling(duration, intensity, profile) {
    const ftp = profile.ftp || 220;
    const warmup = {
      title: 'Cycling Warm-Up',
      items: ['10 min easy spin at 50-60% FTP', '3 x 1 min build-ups (60% → 90% FTP)', '1 min easy between each', 'Cadence: 85-95 rpm'],
    };
    const cooldown = {
      title: 'Cool-Down',
      items: ['10 min easy spin at 50% FTP', 'High cadence: 95-100 rpm', 'Progressive reduction in effort', 'Off-bike stretching: quads, hamstrings, hip flexors'],
    };

    let mainSession;
    if (intensity === 'easy') {
      mainSession = {
        title: `Endurance Ride — ${duration} min`,
        items: [`${duration - 20} min at 55-65% FTP (${Math.round(ftp * 0.55)}-${Math.round(ftp * 0.65)}W)`, 'Cadence: 85-95 rpm', 'HR Zone 2', 'Focus on smooth pedaling', 'Entertainment: podcast or show OK'],
      };
    } else if (intensity === 'moderate') {
      const options = [
        {
          title: 'Sweet Spot Intervals',
          items: [`3 x ${Math.round((duration - 30) / 3)} min at 88-93% FTP (${Math.round(ftp * 0.88)}-${Math.round(ftp * 0.93)}W)`, '5 min easy between intervals', 'Cadence: 85-90 rpm', 'Stay seated, focus on power consistency'],
        },
        {
          title: 'Tempo Ride',
          items: [`${duration - 25} min at 76-85% FTP (${Math.round(ftp * 0.76)}-${Math.round(ftp * 0.85)}W)`, 'Cadence: 80-90 rpm', 'Continuous effort — no coasting', 'Practice aero position if on trainer'],
        },
      ];
      mainSession = options[Math.floor(Math.random() * options.length)];
    } else if (intensity === 'hard') {
      const options = [
        {
          title: 'VO2max Intervals',
          items: [`6 x 3 min at 106-120% FTP (${Math.round(ftp * 1.06)}-${Math.round(ftp * 1.2)}W)`, '3 min easy recovery between', 'Cadence: 95-105 rpm', 'Target HR: Zone 4-5', 'Full gas — this is where fitness is built'],
        },
        {
          title: 'Over-Under Intervals',
          items: [`4 x ${Math.round((duration - 30) / 4)} min alternating:`, `2 min at 95% FTP (${Math.round(ftp * 0.95)}W)`, `1 min at 105% FTP (${Math.round(ftp * 1.05)}W)`, '4 min easy between sets', 'Teaches body to clear lactate at threshold'],
        },
      ];
      mainSession = options[Math.floor(Math.random() * options.length)];
    } else {
      mainSession = {
        title: 'Race Simulation',
        items: [`${duration - 20} min simulating race effort`, `Average target: 85-95% FTP (${Math.round(ftp * 0.85)}-${Math.round(ftp * 0.95)}W)`, 'Practice nutrition every 20 min', 'Include 3 x 2 min surges at 110% FTP', 'Practice pacing discipline'],
      };
    }

    const targetHR = this.getTargetHR(intensity, profile);

    return {
      type: 'cycling',
      title: mainSession.title,
      duration,
      intensity,
      targetHR,
      sections: [
        { name: 'Warm-Up', time: '12 min', blocks: [warmup] },
        { name: 'Main Session', time: `${duration - 22} min`, blocks: [mainSession] },
        { name: 'Cool-Down', time: '10 min', blocks: [cooldown] },
      ],
      notes: this.generateNotes('cycling', intensity, profile),
    };
  },

  // ── Swimming Session Generator ────────────────────────
  generateSwimming(duration, intensity, profile) {
    const warmup = {
      title: 'Swim Warm-Up',
      items: ['200m easy freestyle', '4 x 50m drill (catch-up / finger drag / fist)', '4 x 50m build (easy → fast)', '100m kick with board'],
    };
    const cooldown = {
      title: 'Cool-Down',
      items: ['200m easy backstroke or choice', '100m pull with paddles (relaxed)', 'Total cool-down: 300m'],
    };

    let mainSession;
    const mainTime = duration - 20;

    if (intensity === 'easy') {
      mainSession = {
        title: `Endurance Swim — ${mainTime} min`,
        items: ['Continuous swim at easy pace', 'Mix strokes: 200m free / 100m back / 100m breast', `Target: ${Math.round(mainTime * 30)} meters total`, 'Focus on long strokes and breathing rhythm'],
      };
    } else if (intensity === 'moderate') {
      mainSession = {
        title: 'Aerobic Threshold Set',
        items: ['8 x 100m at moderate pace (1:50-2:00 /100m)', '15s rest between reps', '4 x 200m descending (each faster)', '20s rest between reps', '4 x 50m sprint finish', `Total main set: ~${Math.round(mainTime * 28)}m`],
      };
    } else if (intensity === 'hard') {
      mainSession = {
        title: 'Interval Set — Speed Work',
        items: ['6 x 100m at threshold pace (1:40-1:50 /100m)', '20s rest', '4 x 50m MAX effort', '30s rest', '4 x 200m at race pace', '15s rest', 'Paddles OK for pull sets'],
      };
    } else {
      mainSession = {
        title: 'Race Pace Simulation',
        items: ['750m continuous at race pace', '2 min rest', '750m continuous — try to negative split', 'Focus on sighting every 8 strokes', 'Practice open water technique'],
      };
    }

    const targetHR = this.getTargetHR(intensity, profile);

    return {
      type: 'swimming',
      title: mainSession.title,
      duration,
      intensity,
      targetHR,
      sections: [
        { name: 'Warm-Up', time: '10 min (~600m)', blocks: [warmup] },
        { name: 'Main Set', time: `${mainTime} min`, blocks: [mainSession] },
        { name: 'Cool-Down', time: '10 min (~300m)', blocks: [cooldown] },
      ],
      notes: this.generateNotes('swimming', intensity, profile),
    };
  },

  // ── HIIT / Metcon Generator ────────────────────────
  generateHIIT(duration, intensity, equipment, profile) {
    const warmup = {
      title: 'HIIT Warm-Up',
      items: ['3 min easy cardio (bike, row, or jump rope)', '10 Air Squats', '10 Push-Ups', '10 Jumping Jacks', '5 Burpees (slow, controlled)', 'Dynamic stretches x 2 min'],
    };

    const metcons = [
      {
        title: `Tabata Assault — ${Math.floor(duration * 0.6)} min`,
        items: ['8 rounds Tabata (20s on / 10s off) x 4 exercises:', '→ Assault Bike', '→ Burpees', '→ Kettlebell Swings @ 24kg', '→ Box Jumps 24"', '1 min rest between exercises', 'Score: total reps per exercise'],
      },
      {
        title: 'Death by Burpees + Row',
        items: ['Minute 1: 1 Burpee + Row remaining time', 'Minute 2: 2 Burpees + Row remaining time', 'Continue adding 1 Burpee per minute', 'When you can\'t complete burpees in time: FINISH', 'Score: total cal rowed + last round completed'],
      },
      {
        title: `${Math.floor((duration - 15) / 5)} Round Circuit`,
        items: ['30s Assault Bike (MAX effort)', '30s Rest', '30s KB Swings @ 24kg', '30s Rest', '30s Burpee Box Jump-Overs', '30s Rest', '30s Row (MAX calories)', '30s Rest', `Repeat ${Math.floor((duration - 15) / 5)} rounds`],
      },
      {
        title: 'The Filthy Fifty (Modified)',
        items: ['For Time:', '30 Box Jumps (24")', '30 Jumping Pull-Ups', '30 KB Swings @ 16kg', '30 Walking Lunges', '30 Knees-to-Elbows', '30 Push Press @ 30kg', '30 Hip Extensions', '30 Wall Balls @ 9kg', '30 Burpees', '30 Double-Unders (or 90 singles)', `Time Cap: ${duration - 10} min`],
      },
    ];

    const selected = metcons[Math.floor(Math.random() * metcons.length)];
    const targetHR = this.getTargetHR(intensity, profile);

    return {
      type: 'hiit',
      title: selected.title,
      duration,
      intensity,
      targetHR,
      sections: [
        { name: 'Warm-Up', time: '8 min', blocks: [warmup] },
        { name: 'HIIT / Metcon', time: `${duration - 15} min`, blocks: [selected] },
        { name: 'Cool-Down', time: '7 min', blocks: [this.cfCooldown()] },
      ],
      notes: this.generateNotes('hiit', intensity, profile),
    };
  },

  // ── Helper Methods ────────────────────────
  getTargetHR(intensity, profile) {
    const max = profile.maxHR || 179;
    const ranges = {
      easy: { min: Math.round(max * 0.6), max: Math.round(max * 0.7) },
      moderate: { min: Math.round(max * 0.7), max: Math.round(max * 0.8) },
      hard: { min: Math.round(max * 0.8), max: Math.round(max * 0.9) },
      competition: { min: Math.round(max * 0.85), max: Math.round(max * 0.95) },
    };
    return ranges[intensity] || ranges.moderate;
  },

  generateNotes(type, intensity, profile) {
    const notes = [];

    // Weight-based note
    if (profile.weight > 90) {
      notes.push(`<strong>Weight consideration:</strong> At ${profile.weight}kg, prioritize joint-friendly modifications. Use rower/bike over running for recovery sessions. Consider lighter loads with more reps for metcons.`);
    }

    // Age-based note
    if (profile.age > 40) {
      notes.push(`<strong>Recovery priority:</strong> At ${profile.age}, recovery is key. Ensure 7-8 hours of sleep and manage total volume carefully. Consider extra rest if Body Battery is below 50.`);
    }

    // Goal-specific
    const goalNotes = {
      'half-marathon': '<strong>Half-Marathon prep:</strong> This session contributes to your running base. Keep easy runs truly easy — build aerobic capacity without unnecessary fatigue.',
      'triathlon': '<strong>Triathlon prep:</strong> Balance training across swim/bike/run. Consider brick sessions (bike→run) on weekends.',
      'swimrun': '<strong>SwimRun prep:</strong> Practice transitions. Run in swim gear when possible. Build open water confidence.',
      'crossfit-comp': '<strong>Competition prep:</strong> Focus on weaknesses. Track benchmark WoD times for progress.',
    };
    if (goalNotes[profile.goal]) notes.push(goalNotes[profile.goal]);

    // Intensity note
    if (intensity === 'easy') {
      notes.push('<strong>Recovery session:</strong> Keep intensity LOW. This is active recovery — resist the urge to push harder. Nasal breathing is a good intensity check.');
    } else if (intensity === 'hard' || intensity === 'competition') {
      notes.push('<strong>High intensity:</strong> Ensure proper fueling 2-3 hours before. Hydrate well. Have a recovery shake within 30 min after training.');
    }

    // HR Zones
    const hr = this.getTargetHR(intensity, profile);
    notes.push(`<strong>Target HR range:</strong> ${hr.min}-${hr.max} bpm. Use your Garmin watch to stay in the right zone.`);

    return notes;
  },
};

// ── Training Plan Templates ────────────────────────
const TrainingPlans = {
  'half-marathon': {
    title: 'Half-Marathon — 12 Week Plan',
    weeks: [
      { name: 'Week 1 — Base Building', sessions: [
        { day: 'Monday', type: 'CrossFit WoD (light)', duration: '60 min' },
        { day: 'Tuesday', type: 'Easy Run 5km', duration: '35 min' },
        { day: 'Wednesday', type: 'CrossFit Strength', duration: '60 min' },
        { day: 'Thursday', type: 'Easy Run 6km', duration: '40 min' },
        { day: 'Friday', type: 'CrossFit Metcon', duration: '45 min' },
        { day: 'Saturday', type: 'Long Run 10km', duration: '60 min' },
        { day: 'Sunday', type: 'Rest / Yoga', duration: '—' },
      ]},
      { name: 'Week 2 — Base Building', sessions: [
        { day: 'Monday', type: 'CrossFit WoD', duration: '60 min' },
        { day: 'Tuesday', type: 'Easy Run 6km', duration: '38 min' },
        { day: 'Wednesday', type: 'CrossFit Strength', duration: '60 min' },
        { day: 'Thursday', type: 'Tempo Run 5km', duration: '35 min' },
        { day: 'Friday', type: 'CrossFit Metcon', duration: '50 min' },
        { day: 'Saturday', type: 'Long Run 12km', duration: '72 min' },
        { day: 'Sunday', type: 'Rest / Easy Swim', duration: '40 min' },
      ]},
      { name: 'Week 3 — Build Phase', sessions: [
        { day: 'Monday', type: 'CrossFit WoD', duration: '60 min' },
        { day: 'Tuesday', type: 'Interval Run: 6x800m', duration: '50 min' },
        { day: 'Wednesday', type: 'CrossFit Olympic Lifts', duration: '60 min' },
        { day: 'Thursday', type: 'Easy Run 7km', duration: '42 min' },
        { day: 'Friday', type: 'CrossFit Metcon', duration: '45 min' },
        { day: 'Saturday', type: 'Long Run 14km', duration: '82 min' },
        { day: 'Sunday', type: 'Rest', duration: '—' },
      ]},
    ],
  },
  'triathlon': {
    title: 'Olympic Triathlon — 16 Week Plan',
    weeks: [
      { name: 'Week 1 — Foundation', sessions: [
        { day: 'Monday', type: 'Swim — Technique 1500m', duration: '45 min' },
        { day: 'Tuesday', type: 'CrossFit WoD (light)', duration: '50 min' },
        { day: 'Wednesday', type: 'Bike — Endurance 20km', duration: '50 min' },
        { day: 'Thursday', type: 'Run — Easy 5km', duration: '35 min' },
        { day: 'Friday', type: 'CrossFit Strength', duration: '60 min' },
        { day: 'Saturday', type: 'Brick: Bike 30km + Run 3km', duration: '90 min' },
        { day: 'Sunday', type: 'Rest / Easy Swim', duration: '30 min' },
      ]},
      { name: 'Week 2 — Foundation', sessions: [
        { day: 'Monday', type: 'Swim — Intervals 2000m', duration: '50 min' },
        { day: 'Tuesday', type: 'CrossFit WoD', duration: '55 min' },
        { day: 'Wednesday', type: 'Bike — Sweet Spot', duration: '60 min' },
        { day: 'Thursday', type: 'Run — Tempo 6km', duration: '40 min' },
        { day: 'Friday', type: 'CrossFit Metcon', duration: '45 min' },
        { day: 'Saturday', type: 'Long Bike 40km', duration: '80 min' },
        { day: 'Sunday', type: 'Easy Run 5km + Stretching', duration: '40 min' },
      ]},
    ],
  },
  'swimrun': {
    title: 'SwimRun — 10 Week Plan',
    weeks: [
      { name: 'Week 1 — Adaptation', sessions: [
        { day: 'Monday', type: 'CrossFit WoD', duration: '60 min' },
        { day: 'Tuesday', type: 'Run 6km + Pool 1000m', duration: '70 min' },
        { day: 'Wednesday', type: 'CrossFit Strength', duration: '60 min' },
        { day: 'Thursday', type: 'Transition practice: 4x(400m run + 200m swim)', duration: '60 min' },
        { day: 'Friday', type: 'CrossFit Metcon', duration: '50 min' },
        { day: 'Saturday', type: 'Long Run 12km (trail if possible)', duration: '75 min' },
        { day: 'Sunday', type: 'Open Water Swim 1500m', duration: '40 min' },
      ]},
    ],
  },
  'crossfit-comp': {
    title: 'CrossFit Competition — 8 Week Prep',
    weeks: [
      { name: 'Week 1 — Testing & Baseline', sessions: [
        { day: 'Monday', type: 'Benchmark: Fran + 1RM Snatch', duration: '75 min' },
        { day: 'Tuesday', type: 'Running: 5km Time Trial', duration: '40 min' },
        { day: 'Wednesday', type: 'Olympic Lifting + Gymnastics', duration: '90 min' },
        { day: 'Thursday', type: 'Active Recovery — Easy Row 5km', duration: '30 min' },
        { day: 'Friday', type: 'Heavy Day: Back Squat 1RM + Deadlift 1RM', duration: '75 min' },
        { day: 'Saturday', type: 'Competition Simulation: 3 WoDs', duration: '120 min' },
        { day: 'Sunday', type: 'Rest / Mobility', duration: '—' },
      ]},
    ],
  },
};

// Pace helper functions
function parsePace(paceStr) {
  // "5:45" → 5.75 (decimal minutes per km)
  const parts = paceStr.split(':');
  return parseInt(parts[0]) + parseInt(parts[1]) / 60;
}

function paceAdjust(paceStr, secondsDelta) {
  const parts = paceStr.split(':');
  let totalSeconds = parseInt(parts[0]) * 60 + parseInt(parts[1]) + secondsDelta;
  const min = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}
