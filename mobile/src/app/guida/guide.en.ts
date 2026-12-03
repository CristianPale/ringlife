import type { GuideTopic, GuideTopicId } from './guide';

/**
 * The Guide in English (docs/adr/0054, docs/adr/0040): the same pages as `GUIDE`, with the same ids, groups and links.
 * Formulas follow `docs/scores.md` exactly, as in the Italian text: when a formula changes, both languages change.
 * Typed against the Italian ids, so the build fails if a page is missing here.
 */
export const GUIDE_EN: Readonly<Record<GuideTopicId, GuideTopic>> = {
  // ── The indices ───────────────────────────────────────────────────────────────────────────────────────────────
  'come-leggere': {
    group: 'indici',
    title: 'How to read the indices',
    lead: 'Every index goes from 0 to 100, and higher is better. The level next to it shows how you are compared with your usual, not compared with other people.',
    sections: [
      {
        heading: 'Your average',
        paragraphs: [
          'RingLife compares each value with your last 28 days, today excluded. It takes the middle value (the median) and how far your values usually stray from it.',
          'Today’s deviation is measured in those units, from −3 to +3. So a Recovery of 64 can be a normal day for you and a low day for someone else.',
        ],
      },
      {
        heading: 'The level',
        paragraphs: [
          'The tube goes from −3 to +3 deviations. Your usual lies between the two marks. The bubble is today’s value.',
          'The bubble is green when you are within your usual or better, amber when you are worse. It is always written in words next to it too: for resting heart rate, for example, being on the left means being better.',
        ],
      },
      {
        heading: 'Calibration',
        paragraphs: [
          'An average needs at least 7 days. For night measurements the first comparison comes on the eighth night, because tonight does not count towards the average. Until then Today says how many nights are left, and the level stays empty and dashed.',
        ],
      },
      {
        heading: 'The fixed zones',
        paragraphs: [
          'In the detail of each index you also find two thresholds that are the same for everyone: 85 and 70. From 85 up the day is excellent; below 70 it is better to take it easy. They are starting thresholds, not medical values.',
        ],
      },
    ],
    related: ['recupero', 'indice-sonno', 'movimento', 'stress'],
  },
  recupero: {
    group: 'indici',
    title: 'Recovery',
    lead: 'How well your body has recovered from the night and the day before, from 0 to 100. It sits in the centre of the dial on Today.',
    sections: [
      {
        heading: 'What it is made of',
        paragraphs: [
          'Five signals with fixed weights: night heart rate variability (HRV) 35%, night resting heart rate 25%, night temperature 15%, Sleep index 15%, yesterday’s Stress 10%.',
          'HRV, resting heart rate and temperature are compared with your average. A value equal to the average is worth 75 points; each deviation in the good direction adds 12.5, and each one in the bad direction takes away 12.5. Sleep and Stress count with their own scores.',
          'If a signal is missing, its weight goes to the others. If signals are missing for more than half of the weight, Recovery is not calculated.',
        ],
      },
      {
        heading: 'The verdict',
        paragraphs: [
          'From 85 up: “You can push”. From 70 to 84: “A normal day”. Below 70: “Take it easy today”. These are wellbeing suggestions, not medical advice.',
          '“What weighs on the number” shows the two signals that cost you the most points compared with your usual.',
        ],
      },
    ],
    related: ['hrv', 'battito-riposo', 'temperatura', 'affaticamento', 'come-leggere'],
  },
  'indice-sonno': {
    group: 'indici',
    title: 'Sleep index',
    lead: 'How the night went, from 0 to 100. It belongs to the day you wake up.',
    sections: [
      {
        heading: 'What it is made of',
        paragraphs: [
          'Duration compared with your goal 30%, efficiency 15%, share of deep sleep 15%, share of REM 15%, awakenings and minutes awake 10%, regularity of your sleep times 10%, lowest heart rate of the night compared with your average 5%.',
          'Duration: sleeping as long as your goal is worth 100; more gives no extra points. Efficiency: sleeping 95% of the time in bed is worth 100, 75% is worth 0. Deep: 15% of the night is worth 100. REM: 20% is worth 100. Each awakening takes away 10 points, each minute awake half a point.',
        ],
      },
      {
        heading: 'Where the data comes from',
        paragraphs: [
          'The ring works out the stages: RingLife receives them already split into light, deep, REM and awake. You change your sleep goal in Settings › Goals.',
        ],
      },
    ],
    related: ['fasi-sonno', 'regolarita', 'debito-sonno', 'come-leggere'],
  },
  movimento: {
    group: 'indici',
    title: 'Movement',
    lead: 'How much and how often you moved during a day, from 0 to 100. It is calculated once the day is over.',
    sections: [
      {
        heading: 'What it is made of',
        paragraphs: [
          'Steps compared with your goal 40%, active hours 30%, minutes with a high heart rate 20%, no long breaks 10%.',
          'An hour is active with at least 250 steps; 10 active hours are worth 100. Thirty minutes with your heart rate in the moderate or high zone are worth 100. Each hour spent in breaks of at least 2 hours in a row, between 07:00 and 23:00, takes away 12.5 points.',
        ],
      },
      {
        heading: 'During the day',
        paragraphs: [
          'Until the day is over, Today shows your steps compared with your goal. Yesterday’s index and the hour-by-hour detail are on the Movement page.',
        ],
      },
    ],
    related: ['calorie', 'zone-battito', 'come-leggere'],
  },
  stress: {
    group: 'indici',
    title: 'Stress',
    lead: 'How calm the day was, from 0 to 100: higher is better, as with the other indices. It is calculated once the day is over.',
    sections: [
      {
        heading: 'The ring’s stress',
        paragraphs: [
          'During the day the ring estimates stress from your heart rate, on a scale from 0 to 100 where higher means more stress. It is the number you see in “Measure now”. The Stress index turns it around: the higher it is, the calmer the day was.',
        ],
      },
      {
        heading: 'What it is made of',
        paragraphs: [
          'Load, 70%: the share of measurements between 07:00 and 23:00 with high stress, that is 60 or more. With half of the measurements high, the load is worth 0.',
          'Evening recovery, 30%: it compares stress between 19:00 and 23:00 with stress during the day. If it drops by 20 points in the evening it is worth 100; if it rises by 20 it is worth 0.',
          'It needs at least 8 measurements during the day. Today’s Recovery uses yesterday’s Stress.',
        ],
      },
    ],
    related: ['recupero', 'misura-ora', 'come-leggere'],
  },
  'debito-sonno': {
    group: 'indici',
    title: 'Sleep debt',
    lead: 'How many hours of sleep you are short of your goal over the last 7 days. The lower, the better.',
    sections: [
      {
        heading: 'How it is calculated',
        paragraphs: [
          'For each night only the time you slept less than your goal counts. Recent nights weigh more: the latest weighs 7 times the oldest. On average each night weighs 1, so one hour less every night makes 7 hours of debt.',
          'An extra hour of sleep does not cancel another night’s debt: the debt goes down when the short nights drop out of the 7 days.',
        ],
      },
    ],
    related: ['indice-sonno'],
  },
  affaticamento: {
    group: 'indici',
    title: 'Signs of fatigue',
    lead: 'A notice in the Recovery detail when the night shows several signs of fatigue together.',
    sections: [
      {
        heading: 'The three signs',
        paragraphs: [
          'Resting heart rate at least 1 deviation above your average, heart rate variability (HRV) at least 1 below, temperature at least 1 above.',
          'Two signs: “caution”. Three signs: “high” level, with the text “Rest recommended today”. If the Diary has alcohol from the evening before, the notice mentions it as a possible cause and does not go beyond “caution”.',
        ],
      },
      {
        paragraphs: ['It does not change the Recovery number, and it is not a diagnosis.'],
      },
    ],
    related: ['recupero', 'battito-riposo', 'hrv', 'temperatura'],
  },

  // ── The ring’s measurements ───────────────────────────────────────────────────────────────────────────────────
  stanotte: {
    group: 'misure',
    title: 'Last night',
    lead: 'Your body’s measurements while you slept, in Sleep › “Your body, last night”, each compared with your average.',
    sections: [
      {
        paragraphs: [
          'Resting heart rate: how fast your heart beats at rest during sleep. If it is lower than usual, your body has generally recovered.',
          'Heart rate variability (HRV): how much the time between one beat and the next changes. If it is higher than usual, your body has generally recovered.',
          'Temperature: how far your finger temperature is from your average. Only the difference counts.',
          'Blood oxygen (SpO2): the percentage of oxygen your blood carries. The trend is what counts.',
          'Lowest heart rate: the lowest value of the night. It weighs on the Sleep index; resting heart rate weighs on Recovery.',
        ],
      },
    ],
    related: ['battito-riposo', 'hrv', 'temperatura', 'ossigeno', 'come-leggere'],
  },
  'battito-riposo': {
    group: 'misure',
    title: 'Resting heart rate',
    lead: 'How many beats per minute (bpm) your heart makes while you sleep. The lower it is compared with your usual, the better recovered you are.',
    sections: [
      {
        paragraphs: [
          'It comes from the measurements the ring takes by itself during the night, every few minutes. You choose the interval in Settings › Ring.',
          'A resting heart rate higher than usual for a few nights can come from fatigue, alcohol, a late meal, heat or an illness on the way. One night alone says little: the trend is what counts.',
        ],
      },
    ],
    related: ['recupero', 'hrv', 'eta-cardio'],
  },
  hrv: {
    group: 'misure',
    title: 'Heart rate variability (HRV)',
    lead: 'How much the time between one beat and the next varies, in milliseconds (ms). At night, the higher it is, the more relaxed and recovered your body is.',
    sections: [
      {
        paragraphs: [
          'The heart does not beat like a metronome: the gap between two beats changes all the time. When your body is at rest it changes more; when it is under strain or tired it changes less.',
          'Values vary a lot from person to person, so RingLife does not compare you with others: it only looks at the deviation from your average. It makes up 35% of Recovery.',
          'The ring measures it mostly at night, at 30-minute intervals. In “Measure now” you can measure it while awake, but a daytime value cannot be compared with night ones.',
        ],
      },
    ],
    related: ['recupero', 'battito-riposo', 'misura-ora'],
  },
  temperatura: {
    group: 'misure',
    title: 'Temperature',
    lead: 'The skin temperature of your finger, estimated by the ring. What counts is how far the night is from your average, not the value in degrees.',
    sections: [
      {
        paragraphs: [
          'The skin of your finger is cooler than your body, and it changes with the room, the bedclothes and the position of your hand. That is why the value in degrees is not what a thermometer would show.',
          'The night-time deviation, though, is useful: a rise of a few tenths of a degree compared with your usual can come with fatigue or an illness on the way. It makes up 15% of Recovery.',
          'The ring does not record it by itself: RingLife has it take a measurement of about 30 seconds after readings with the app open, at most every 30 minutes, and at night in the background, about every hour and a half from your usual bedtime until you wake up, when iOS allows it. These measurements go to the server like the others. “Measure now”, on the Temperature page, takes one straight away, and it stays on your phone. Measurements from the last 48 hours can be seen even without a server.',
        ],
      },
    ],
    related: ['recupero', 'affaticamento', 'misura-ora'],
  },
  ossigeno: {
    group: 'misure',
    title: 'Blood oxygen (SpO2)',
    lead: 'The percentage of oxygen your blood carries (saturation). From the finger it is a rough estimate: what counts is the trend compared with your usual.',
    sections: [
      {
        paragraphs: [
          'The ring measures it with light, through the skin. Movement, cold and a loose ring make it less precise.',
          'RingLife does not use thresholds that are the same for everyone: it looks at how your night median changes over time. See “Night breathing”.',
        ],
      },
    ],
    related: ['respiro-notturno', 'misura-ora'],
  },
  'battito-oggi': {
    group: 'misure',
    title: 'Heart rate today',
    lead: 'The heart rate measurements the ring took today, with your night resting heart rate as a reference.',
    sections: [
      {
        paragraphs: [
          'The ring measures your heart rate by itself, at intervals you choose in Settings › Ring. Where the line breaks, the ring did not measure: it was off your finger, charging, or the measurement failed.',
          'The dashed line is your night resting heart rate. During the day your heart rate stays above it: it rises when you stand, after a coffee or while walking.',
          'Tap the chart to read the time and heart rate. Measurements from the last 48 hours stay on your phone.',
        ],
      },
    ],
    related: ['battito-riposo', 'misura-ora', 'zone-battito'],
  },
  'eta-cardio': {
    group: 'misure',
    title: 'Cardio age',
    lead: 'The age at which a typical person has the same maximal oxygen uptake (VO2max) as you. The further below your real age it is, the fitter your heart and lungs.',
    sections: [
      {
        heading: 'How it is estimated',
        paragraphs: [
          'Maximum heart rate estimated from age: 208 − 0.7 × age. Resting heart rate: the median of the last 14 nights, at least 5.',
          'Estimated VO2max: 15.3 × maximum heart rate ÷ resting heart rate, in millilitres of oxygen per kilo per minute. Then RingLife looks for the age at which that value is the population median, from a large registry of exercise tests.',
        ],
      },
      {
        heading: 'Limits',
        paragraphs: [
          'It is an estimate from formulas, not an exercise test. Your resting heart rate at night is lower than when awake, so the estimate tends to be optimistic. It needs your year of birth in Settings › Profile; your sex makes the estimate more precise.',
        ],
      },
    ],
    related: ['battito-riposo', 'zone-battito'],
  },
  'zone-battito': {
    group: 'misure',
    title: 'Heart rate zones',
    lead: 'Five intensity bands, as a percentage of your maximum heart rate estimated from your age.',
    sections: [
      {
        paragraphs: [
          'Zone 1 from 50% of your maximum heart rate, zone 2 from 60%, zone 3 from 70%, zone 4 from 80%, zone 5 from 90%. Maximum heart rate is estimated as 208 − 0.7 × age.',
          'You see the zones during a workout and in its summary. They need your year of birth in Settings › Profile.',
          'The Movement index on the server uses a fixed threshold in beats per minute instead, because the server does not know your age.',
        ],
      },
    ],
    related: ['allenamento', 'eta-cardio'],
  },
  calorie: {
    group: 'misure',
    title: 'Daily calories',
    lead: 'An estimate of the calories you burn in a day: at rest, walking and digesting.',
    sections: [
      {
        paragraphs: [
          'At rest: the Mifflin-St Jeor formula from age, height, weight and sex (without sex, the average of the two formulas). Walking: steps × weight in kilos × 0.0005. Digestion: 10% of the total.',
          'It needs your year of birth, height and weight in Settings › Profile. Your profile stays on your phone and does not go to the server.',
          'The calories of a workout are a different estimate, made from your heart rate: see “Workout”.',
        ],
      },
    ],
    related: ['movimento', 'allenamento'],
  },

  // ── Sleep ─────────────────────────────────────────────────────────────────────────────────────────────────────
  'fasi-sonno': {
    group: 'sonno',
    title: 'Sleep stages',
    lead: 'The night alternates light, deep and REM sleep, with short awakenings. The ring works out the stages.',
    sections: [
      {
        paragraphs: [
          'Light: the longest stage, a passage between the others.',
          'Deep: the most restful stage, when the body repairs itself. There is more of it in the first part of the night.',
          'REM (Rapid Eye Movement): the stage when you dream most and the mind processes the day. There is more of it towards the morning.',
          'Awake: the minutes spent awake in bed after falling asleep.',
        ],
      },
      {
        heading: 'Compared with your usual',
        paragraphs: [
          'Each stage is compared with your usual minutes. More deep and more REM are better, more minutes awake are worse; light is neither better nor worse.',
          'The ring estimates the stages from movement and heart rate: it is less precise than a sleep study in a laboratory.',
        ],
      },
    ],
    related: ['indice-sonno'],
  },
  regolarita: {
    group: 'sonno',
    title: 'Sleep regularity',
    lead: 'How steady your sleep times stay from one night to the next, from 0 to 100.',
    sections: [
      {
        paragraphs: [
          'It looks at the sleep midpoint of the last 7 nights, at least 5. 70% of the score says how much it changes from one night to the next: if it varies by 90 minutes or more it is worth 0. 30% says how far the weekend moves away from workdays: 2 hours or more are worth 0.',
          'Steady times help your body clock. It makes up 10% of the Sleep index.',
        ],
      },
    ],
    related: ['punto-medio', 'jet-lag-sociale', 'ritmo-circadiano'],
  },
  'punto-medio': {
    group: 'sonno',
    title: 'Sleep midpoint',
    lead: 'The time halfway between falling asleep and waking up. It tells you at what time of day your sleep falls.',
    sections: [
      {
        paragraphs: [
          'Example: asleep at 23:30 and awake at 07:30, the midpoint is at 03:30.',
          'The midpoint is steadier than the times of falling asleep and waking up taken alone, because an early alarm or a late evening moves it by only half as much. That is why Regularity, Circadian rhythm and Social jet lag use it.',
        ],
      },
    ],
    related: ['regolarita', 'ritmo-circadiano', 'jet-lag-sociale'],
  },
  'respiro-notturno': {
    group: 'sonno',
    title: 'Night breathing',
    lead: 'Blood oxygen (SpO2) during sleep: the median and the lowest value of the night, compared with your average.',
    sections: [
      {
        paragraphs: [
          'It needs at least 10 oxygen measurements between falling asleep and waking up. The night median is compared with the medians of your previous 28 nights.',
          'If the median stays at least 2 deviations below your average for 3 nights in a row, the card says “Worth watching”. If it happens often, talk to a doctor. It is not a diagnosis: from the finger the measurement is approximate.',
        ],
      },
    ],
    related: ['ossigeno'],
  },

  // ── Plugins ───────────────────────────────────────────────────────────────────────────────────────────────────
  emicrania: {
    group: 'plugin',
    title: 'Migraine',
    lead: 'A headache diary and an estimate of today’s risk, from sleep, heart rate, stress, the diary and air pressure.',
    sections: [
      {
        heading: 'Today’s risk',
        paragraphs: [
          'It adds up the points of the conditions present: short sleep 20, low heart rate variability (HRV) 20, high resting heart rate 10, sleep debt 10, irregular sleep 10, high stress yesterday 10, a lot of caffeine 10, alcohol 10, a drop in pressure 10, night temperature outside your average 5.',
          'From 30 the risk is medium, from 60 high. You change thresholds and limits in Settings › Plugins. They are starting assumptions, not evidence: over time you will see whether they work for you.',
          'Pressure comes from the Home Assistant weather, if the server has it.',
        ],
      },
      {
        heading: 'Diary and report',
        paragraphs: [
          'Log opens a headache with its intensity; you add the details later. From the plugin page you find the month of headaches and the report for your doctor as a PDF, over 30, 90 or 180 days.',
          'From 5 episodes the plugin looks for patterns. From 20 episodes it will be possible to try a personal model.',
        ],
      },
    ],
    related: ['registra', 'hrv', 'debito-sonno', 'regolarita'],
  },
  'energia-prevista': {
    group: 'plugin',
    title: 'Predicted energy',
    lead: 'How your energy changes today, hour by hour, from waking up to going to bed. It is an estimate, not a measurement: the ring does not measure energy.',
    sections: [
      {
        paragraphs: [
          'The curve comes from a well-known two-process model. Sleep pressure builds while you are awake and falls while you sleep: it is calculated over your last 7 nights, so a sleep debt lowers the whole day. The circadian rhythm follows the times you usually sleep: a dip in the early afternoon and a peak in the late afternoon.',
          'Three corrections: the first hour after waking is lower (sleep inertia), caffeine logged today lifts the curve for a few hours, and a Recovery above or below your average shifts it a little. Values go from 0 to 100, on a fixed scale: after a short night the whole curve is lower.',
          'In the 24-hour dial, energy is an arc inside the circle, along your waking hours: the fuller the stroke, the more energy. Below the dial a line tells you your energy now and the next dip or peak.',
          'Log › Energy asks how you feel, from 1 to 5. The plugin page compares your answers with the prediction: with enough answers the model can be tuned to you.',
          'Before the dip, a break outdoors, a little movement or guided breathing can help. Caffeine is best kept inside its window.',
        ],
      },
    ],
    related: ['giro', 'finestra-caffeina', 'debito-sonno', 'registra'],
  },
  'finestra-caffeina': {
    group: 'plugin',
    title: 'Caffeine window',
    lead: 'What time to start and what time to stop caffeine, from your wake-up time and your sleep goal.',
    sections: [
      {
        paragraphs: [
          'Start: your wake-up time plus the delay you choose, 90 minutes by default. End: your bedtime minus the stop hours, 8 by default. Bedtime is your wake-up time minus your sleep goal.',
          'Example: alarm at 07:00 and 8 hours of sleep. Start at 08:30, bedtime at 23:00, stop at 15:00.',
          'Caffeine stays in your body for hours: an afternoon coffee can shorten your sleep even if you still fall asleep. Wake-up time and goal follow Settings › Goals; delay and stop are changed in Settings › Plugins.',
          'In the 24-hour dial the window is the caffeine arc.',
        ],
      },
    ],
    related: ['giro', 'registra'],
  },
  'ritmo-circadiano': {
    group: 'plugin',
    title: 'Circadian rhythm',
    lead: 'How close your sleep midpoint is to your target, and how much it changes from one night to the next.',
    sections: [
      {
        paragraphs: [
          'The target is the midpoint between the bedtime and the wake-up time you chose. The plugin compares it with the average of the last 7 nights, at least 4.',
          'If your sleep falls more than 30 minutes after the target, it suggests morning light and a little movement soon after waking, which help move it earlier. If the midpoint changes by more than an hour from one night to the next, it suggests steadier times.',
        ],
      },
    ],
    related: ['punto-medio', 'regolarita', 'jet-lag-sociale'],
  },
  'jet-lag-sociale': {
    group: 'plugin',
    title: 'Social jet lag',
    lead: 'How far your sleep moves at the weekend compared with workdays. For your body a big shift is like changing time zone twice a week.',
    sections: [
      {
        heading: 'Where the name comes from',
        paragraphs: [
          'After a flight your body clock stays on the time zone you left and takes days to adjust: that is jet lag. Social jet lag is the same gap without travelling. On workdays the alarm gets you up earlier than your body clock would like; at the weekend you sleep when it wants.',
          'On Friday evening you shift later, and on Monday morning you jump back all at once. The term comes from the chronotype studies of Till Roenneberg and colleagues, published from 2006.',
        ],
      },
      {
        heading: 'How RingLife calculates it',
        paragraphs: [
          'For each night it takes the sleep midpoint, the time halfway between falling asleep and waking up. Then it splits the last 4 weeks into two groups, by the day you wake up: Saturday and Sunday are free days, Monday to Friday are workdays.',
          'For each group it takes the middle value (the median), so one unusual night does not move the result. Social jet lag is the difference between the two. It needs at least 2 weekend nights and 3 workday nights.',
        ],
      },
      {
        heading: 'An example',
        paragraphs: [
          'On workdays you sleep from 23:30 to 07:00: midpoint at 03:15. At the weekend you sleep from 01:00 to 09:30: midpoint at 05:15. Social jet lag is 2 hours later: high level.',
        ],
      },
      {
        heading: 'How to read it',
        paragraphs: [
          'Under 1 hour the level is low, from 1 to 2 hours medium, from 2 hours high. “Later” means that at the weekend you sleep later, the most common case. “Earlier” means that at the weekend you shift ahead.',
          'The thresholds are starting values, not medical values.',
        ],
      },
      {
        heading: 'What you can do',
        paragraphs: [
          'Keep your weekend wake-up time within an hour of your workday one, and get morning light soon after waking. If you stay up late on Saturday, at least bring Sunday forward: Monday will weigh less.',
        ],
      },
      {
        heading: 'Limits',
        paragraphs: [
          'Saturday and Sunday always count as free days. If you work at weekends or do shifts, the result does not describe your week. Only nights with sleep recorded by the ring count.',
        ],
      },
    ],
    related: ['punto-medio', 'regolarita', 'ritmo-circadiano'],
  },
  'vitamina-d': {
    group: 'plugin',
    title: 'Vitamin D',
    lead: 'How many minutes in the sun are enough today for vitamin D, and after how many you risk sunburn, from the UV index at home and your skin type.',
    sections: [
      {
        paragraphs: [
          'The UV index comes from the Home Assistant weather, every hour. The plugin uses the higher of yesterday’s peak and today’s so far, because in the morning today’s UV is still low.',
          'From your skin type (from 1, very fair skin, to 6, very dark skin) it estimates after how many minutes sunburn begins. For vitamin D, with face and arms uncovered in the middle of the day, about a quarter of that time is enough.',
          'Below UV 3 the skin makes little vitamin D: the plugin says so instead of giving minutes. These are starting rules of thumb: you choose your skin type in Settings › Plugins.',
        ],
      },
    ],
  },
  'report-settimanale': {
    group: 'plugin',
    title: 'Weekly report',
    lead: 'Sleep, Movement and Recovery over the last 7 days compared with the week before.',
    sections: [
      {
        paragraphs: [
          'For each index it compares the average of the last 7 days with that of the 7 before. It needs at least 3 days per week. A change of at least 8 points is pointed out.',
        ],
      },
    ],
    related: ['indice-sonno', 'movimento', 'recupero'],
  },
  allenamento: {
    group: 'plugin',
    title: 'Workout',
    lead: 'A session with live heart rate from the ring: intensity zone, target zone, pause, heart rate recovery and estimated calories.',
    sections: [
      {
        heading: 'Before you start',
        paragraphs: [
          'Choose the activity (walking, running, cycling, gym or other) and, if you like, a target zone from 1 to 5. Next time the app offers you the same choices.',
        ],
      },
      {
        heading: 'During',
        paragraphs: [
          'You see your heart rate, the zone you are in and, with a target zone, whether you are in it, above or below. Outside the zone the text turns amber. Pause stops the clock and does not record beats; Resume carries on.',
        ],
      },
      {
        heading: 'Heart rate recovery',
        paragraphs: [
          'After Finish the ring keeps measuring for one more minute. RingLife compares your heart rate in the last 10 seconds of activity with that from 50 to 60 seconds after the end: how many beats it dropped in one minute.',
          'The more it drops, the faster your heart returns to rest. Compare it with your own sessions of the same activity, not with other people. With “Skip” the session ends straight away, without recovery.',
        ],
      },
      {
        heading: 'Calories',
        paragraphs: [
          'An estimate from heart rate, age, weight and sex, with the formula of Keytel and colleagues (2005). Each beat counts until the next one, at most 5 seconds, so pauses do not count. It was designed for moderate effort: below 90 beats per minute it is less precise. It needs your year of birth and weight in Settings › Profile.',
        ],
      },
      {
        heading: 'Where the data goes',
        paragraphs: [
          'Sessions stay on your phone, the last 50, in History, with your workout minutes for the last 8 weeks. They do not go to the server: one value per second would change your resting heart rate and the indices. During a session the ring does not sync.',
        ],
      },
    ],
    related: ['zone-battito', 'respirazione', 'misura-ora'],
  },
  respirazione: {
    group: 'plugin',
    title: 'Guided breathing',
    lead: 'You breathe following a circle that grows and shrinks, with live heart rate from the ring beside it.',
    sections: [
      {
        paragraphs: [
          'Follow the circle: 4 seconds in, 6 out. Breathing out for longer than you breathe in usually lowers your heart rate. At the end you see your heart rate at the start and at the end.',
          'With “Reduce Motion” the circle stays still: the words Breathe in or Breathe out and the countdown remain. Sessions stay on your phone, in History.',
        ],
      },
    ],
    related: ['allenamento'],
  },

  // ── Using the app ─────────────────────────────────────────────────────────────────────────────────────────────
  giro: {
    group: 'app',
    title: 'The 24-hour dial',
    lead: 'The circle at the top of Today: a whole day, with Recovery in the centre.',
    sections: [
      {
        paragraphs: [
          'The circle is a 24-hour clock that turns clockwise: midnight at the top, midday at the bottom. The sleep arc is the night just gone. The “your usual” band is the time you usually sleep.',
          'If the Caffeine window plugin is on, an arc marks the caffeine hours. The “now” dot moves with your phone’s clock.',
          'If the Predicted energy plugin is on, an arc inside the circle follows the day’s energy: the fuller the stroke, the more energy. The two dots are the dip and the peak.',
          'Slide your finger round the ring: the centre shows the time and what is at that point, that is predicted energy, sleep and the caffeine window. Tap the centre to open the Recovery detail.',
        ],
      },
    ],
    related: ['recupero', 'finestra-caffeina', 'energia-prevista'],
  },
  corpo: {
    group: 'app',
    title: 'The Body tab',
    lead: 'What the ring measures now and what you do with the ring: heart rate today, temperature, Measure now, workout and breathing.',
    sections: [
      {
        paragraphs: [
          'Today answers how you are and what to do today. Body gathers the day’s measurements and the tools: the heart rate chart, temperature, on-demand measurements and sessions.',
          'Workout and breathing appear when the plugin is on, in Settings › Plugins. Your workout minutes for the last 8 weeks are below the two sessions.',
        ],
      },
    ],
    related: ['battito-oggi', 'misura-ora', 'allenamento'],
  },
  'misura-ora': {
    group: 'app',
    title: 'Measure now',
    lead: 'Has the ring measure heart rate, oxygen, heart rate variability (HRV), stress or temperature right now, one at a time.',
    sections: [
      {
        paragraphs: [
          'Each measurement takes about 30 seconds, HRV about a minute. Keep your hand still and your phone close. RingLife collects up to 6 values, 9 for stress, and keeps the middle one.',
          'On-demand measurements stay on your phone and do not go into the indices: the indices use the measurements the ring takes by itself, day and night. Temperature is the exception: the ring does not record it by itself, so RingLife has it measured after readings and sends it to the server.',
        ],
      },
    ],
    related: ['battito-oggi', 'temperatura', 'hrv', 'stress'],
  },
  sincronizzazione: {
    group: 'app',
    title: 'How the app reads the ring',
    lead: 'The ring keeps its measurements for a few days. RingLife reads them over Bluetooth, saves them on your phone and sends them to your home server.',
    sections: [
      {
        heading: 'When it reads',
        paragraphs: [
          'When you open the app, and when you come back to the app at least 15 minutes after the last reading. Pulling down on Today reads straight away. In the background iOS wakes the app from time to time, not before the interval chosen in Settings › Ring: iOS decides when.',
          'After a background reading the app also tries to send the data to the server and to check for alerts, without opening. If iOS does not give it enough time, the data stays on your phone until you open the app.',
          'With background reading on, the app also asks iOS for a reading after your usual wake-up time: iOS grants it when the phone is idle, often while charging. For more readings you can add Shortcuts automations.',
        ],
      },
      {
        heading: 'If something goes wrong',
        paragraphs: [
          'The ring talks to one app at a time: if another app is connected, RingLife cannot see it. If your home server is off, the data waits in a queue on your phone and goes at the next reading.',
          'At every reading RingLife sets the ring’s clock, because the ring does not know the time zone.',
        ],
      },
      {
        heading: 'Away from home',
        paragraphs: [
          'If your home server does not respond, the app shows the last data it downloaded, and below the date on Today it says how old it is. The indices stay as they were last calculated: only the server calculates them.',
          'Meanwhile the ring is still read: today’s steps and the night just gone show up straight away, taken from the ring. Back home, the app sends what it has read and downloads the new indices.',
        ],
      },
      {
        heading: 'Skip',
        paragraphs: [
          'When the app opens, “Skip” cancels the reading: the app stops looking for the ring and does not try the server. To read later, pull down on Today, or come back to the app after a quarter of an hour.',
        ],
      },
    ],
  },
  avvisi: {
    group: 'app',
    title: 'Alerts',
    lead: 'RingLife alerts you when a value is far from your usual, or when something is wrong with the ring or your home server.',
    sections: [
      {
        heading: 'Which ones',
        paragraphs: [
          'On by default: signs of fatigue, night temperature, resting heart rate, heart rate variability (HRV), night breathing, low Recovery for 3 days and, with the plugin on, high migraine risk. Off: sleep debt and low steps.',
          'Alerts based on your average compare values with your last 28 days, on the same scale as the level: “Normal” means at least 2 deviations in one night, or 1 for several nights in a row. They start from the eighth night, when your average is ready.',
        ],
      },
      {
        heading: 'How they arrive',
        paragraphs: [
          'Your home server calculates them when it receives the ring’s data. The app downloads them at the next reading and sends a notification; several alerts together become a single notification. During quiet hours the notification waits.',
          'On the lock screen the text states the problem briefly, or only “a new alert” if you choose the generic text. Every alert stays in the Alerts list, from the bell on Today, even if the notification gets lost.',
          'The phone itself also sends “ring not read for 24 hours”, data not sent for 3 days and the server unreachable for 2.',
          'Night alerts start once the night is over: the server waits for ring data from at least 30 minutes after you wake up. A reading taken as soon as you wake is not enough; the next one is.',
        ],
      },
      {
        heading: 'Notifications from your home server',
        paragraphs: [
          'With notifications from the server on, an alert arrives as soon as the server calculates it, even with the app closed. It goes through Apple’s notification service, but encrypted: Apple only sees “RingLife alert”, and only your phone reads the real text.',
          'It needs an Apple key on your home server and a one-time setup of the app. Until then, alerts arrive as before, when the app reads the ring.',
        ],
      },
      {
        heading: 'Your own alerts',
        paragraphs: [
          'In Settings › Notifications you can build your own alerts, up to 20: a measurement, above or below your average or a value, for how many days in a row. For example “Steps below 3,000 for 3 days in a row”.',
          'Temperature and oxygen are compared only with your average: the finger value is not a thermometer, and for oxygen RingLife does not use medical thresholds.',
        ],
      },
      {
        heading: 'What they are not',
        paragraphs: [
          'They are not diagnoses: they say that a value is far from your usual. Without a server no alerts on values go out; when it is back, a single notification arrives with those from the missing days.',
        ],
      },
    ],
    related: ['come-leggere', 'sincronizzazione', 'automazioni'],
  },
  automazioni: {
    group: 'app',
    title: 'Shortcuts automations',
    lead: 'With a Shortcuts automation your iPhone reads the ring at a set time, even with the app closed. That way the data reaches the server, and the alerts reach you, without opening RingLife.',
    sections: [
      {
        heading: 'Which ones to create',
        paragraphs: [
          'After waking up: “Time of Day”, three quarters of an hour after your alarm. By then the night has been over long enough for the server to give the morning alerts.',
          'Midday and evening: two more “Time of Day” automations, for example at 13:00 and 21:00.',
          'If your iPhone charges overnight, you can also use “Charger disconnected”. “Alarm stopped” reads too early: the night alerts would wait for the next reading.',
        ],
      },
      {
        heading: 'How',
        paragraphs: [
          'In Shortcuts: Automation, “+”, choose the type (“Time of Day”), then “Run Immediately” and turn off “Notify When Run”. As the action, add RingLife’s “Read the ring”.',
          'The app cannot create the automations by itself: you create them once, and they stay.',
        ],
      },
      {
        heading: 'If it does not work',
        paragraphs: [
          'Settings › Ring shows the latest background readings, with who asked for them, how they went and whether the data reached the server. With the app open the automation does not read: the app is already reading.',
        ],
      },
    ],
    related: ['sincronizzazione', 'avvisi'],
  },
  registra: {
    group: 'app',
    title: 'Log and the diary',
    lead: 'The Log button records a headache, caffeine, alcohol, energy or a note. Everything ends up in the Diary.',
    sections: [
      {
        paragraphs: [
          'Log opens on the headache intensity: two taps and the episode is open. While it is open, Today becomes “Episode in progress”, with softer colours.',
          'Caffeine and alcohol are used by the Migraine and Caffeine window plugins. Your everyday caffeine is logged by itself: you set it up in Settings › Habits, and in the Diary you remove it on a day you skip it.',
          'Energy asks how you feel right now, from 1 to 5: it is used to compare Predicted energy with how you really feel.',
        ],
      },
    ],
    related: ['emicrania', 'finestra-caffeina', 'energia-prevista'],
  },
};
