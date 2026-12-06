const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const duration = (b, w) => { let d = mins(w) - mins(b); if (d <= 0) d += 1440; return d; };

export function validate(b) {
  const e = {
    date: b.date, bedtime: b.bedtime, wakeTime: b.wakeTime,
    feeling: Number(b.feeling), napMin: Number(b.napMin ?? 0), lastCaffeine: b.lastCaffeine || null,
  };
  if (!DATE.test(e.date)) return 'Date must be YYYY-MM-DD.';
  if (!HHMM.test(e.bedtime) || !HHMM.test(e.wakeTime)) return 'Times must be HH:MM.';
  if (!Number.isInteger(e.feeling) || e.feeling < 1 || e.feeling > 5) return 'Feeling must be 1-5.';
  if (!Number.isInteger(e.napMin) || e.napMin < 0 || e.napMin > 600) return 'Nap must be 0-600 minutes.';
  if (e.lastCaffeine && !HHMM.test(e.lastCaffeine)) return 'Caffeine time must be HH:MM.';
  e.sleepMin = duration(e.bedtime, e.wakeTime);
  return e;
}

export function insights(es) {
  if (es.length < 3) return { tips: ['Log at least 3 nights to see trends and tips.'] };
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const avgHours = avg(es.map((e) => e.sleepMin)) / 60;
  const avgFeeling = avg(es.map((e) => e.feeling));
  const tips = [];
  if (avgHours < 7) tips.push(`You average ${avgHours.toFixed(1)}h a night, under the 7-9h most adults need. Try to protect 30 more minutes, for example by prepping your morning the night before.`);
  if (es.filter((e) => e.napMin > 90).length >= 2) tips.push('Naps over 90 minutes often cause grogginess. Try 20-30 minutes, or about 90 to finish a full sleep cycle.');
  const bed = es.map((e) => { const m = mins(e.bedtime); return m < 720 ? m + 1440 : m; });
  const spread = Math.max(...bed) - Math.min(...bed);
  if (spread > 90) tips.push(`Your bedtime varies by about ${(spread / 60).toFixed(1)}h. A steadier schedule makes sleep more restorative.`);
  if (es.filter((e) => e.lastCaffeine && mins(e.lastCaffeine) >= 840).length >= 3) tips.push('You often have caffeine after 2pm. Try moving your last cup earlier.');
  if (avgFeeling <= 2.5) tips.push('You often wake up feeling rough. If this lasts 2+ weeks, mention it to a doctor; sleep apnea, low iron and thyroid issues are common causes.');
  if (!tips.length) tips.push('Your logs look steady. Keep it up.');
  tips.push('These tips are general guidance, not medical advice.');
  return { avgHours: +avgHours.toFixed(2), avgFeeling: +avgFeeling.toFixed(2), tips };
}
