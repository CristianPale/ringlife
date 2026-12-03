package com.ringlife.backend.plugin;

import java.util.ArrayList;
import java.util.List;

/**
 * Predicted energy for one day (ADR 0052, docs/scores.md «Energia prevista»): the two-process model (sleep pressure and
 * circadian rhythm) plus an early-afternoon dip, wake-up inertia, caffeine and the Recovery deviation. Pure functions:
 * every time is in hours after the local midnight of the day being forecast (negative = the days before).
 */
final class EnergyModel {

    private EnergyModel() {}

    /** Sleep pressure time constants, in hours: rise while awake, decay while asleep. */
    static final double TAU_RISE = 18.2;
    static final double TAU_DECAY = 4.2;
    /** Sleep pressure at wake-up in the steady state of 16 hours awake and 8 asleep. */
    static final double S_STEADY_WAKE = 0.093;

    static final double CIRCADIAN_AMPLITUDE = 0.20;
    /** Hours after the usual sleep midpoint of the circadian peak and of the early-afternoon dip. */
    static final double CIRCADIAN_PEAK_AFTER_MIDPOINT = 15;
    static final double DIP_AFTER_MIDPOINT = 11;
    static final double DIP_DEPTH = 0.07;
    static final double DIP_WIDTH = 1.0;

    static final double INERTIA = 0.25;
    static final double INERTIA_TAU = 0.5;

    static final double CAFFEINE_EFFECT = 0.06;
    static final double CAFFEINE_CAP = 0.12;
    /** Elimination (5 hours half-life) and absorption time constants, in hours. */
    static final double CAFFEINE_TAU_ELIMINATION = 5 / Math.log(2);
    static final double CAFFEINE_TAU_ABSORPTION = 0.33;

    static final double RECOVERY_EFFECT = 0.02;

    /** Fixed scale from the model value to 0-100: -0.75 is 0, -0.15 is 100. */
    static final double SCALE_LOW = -0.75;
    static final double SCALE_SPAN = 0.60;

    static final int STEP_MINUTES = 15;
    static final double MIN_DAY_HOURS = 12;
    static final double MAX_DAY_HOURS = 20;
    /** A dip must be at least this many points below the highest value before it and after it. */
    static final int DIP_PROMINENCE = 2;

    /** A sleep period. `end` after `start`. */
    record Night(double start, double end) {}

    /** A caffeine drink: when, and the dose (a coffee is 1). */
    record Drink(double at, double dose) {}

    /**
     * What the forecast needs. `nights` are the last 7 nights in order, the last one ending this morning (actual or
     * usual). `usualMidpoint` is the usual sleep midpoint (hours after midnight, can be negative), `usualBedtime` the
     * usual bedtime this evening (hours after today's midnight). `recoveryDeviation` is in [-3, 3], 0 when unknown.
     */
    record Inputs(List<Night> nights, double usualMidpoint, double usualBedtime, List<Drink> drinks, double recoveryDeviation) {
        Inputs {
            if (nights.isEmpty()) {
                throw new IllegalArgumentException("nights");
            }
            nights = List.copyOf(nights);
            drinks = List.copyOf(drinks);
        }
    }

    /**
     * The day's curve: a 0-100 value every {@link #STEP_MINUTES} minutes from `fromMin` (minutes after local midnight,
     * the wake-up). `peak` and `dip` are indices into `points`; `dip` is -1 when the day has no clear dip.
     */
    record Forecast(int fromMin, int stepMin, List<Integer> points, int peak, int dip) {

        int minuteAt(int index) {
            return fromMin + index * stepMin;
        }

        /** The value at the quarter hour nearest to `minute`, or null outside the curve. */
        Integer valueAt(double minute) {
            int index = (int) Math.round((minute - fromMin) / stepMin);
            return index < 0 || index >= points.size() ? null : points.get(index);
        }
    }

    static Forecast forecast(Inputs in) {
        double wake = in.nights().getLast().end();
        double wakeS = pressureAtWake(in.nights());
        double bedtime = Math.clamp(in.usualBedtime(), wake + MIN_DAY_HOURS, wake + MAX_DAY_HOURS);
        int fromMin = (int) Math.round(wake * 60);
        int count = (int) Math.floor((bedtime - wake) * 60 / STEP_MINUTES) + 1;

        List<Integer> points = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            double t = (fromMin + i * STEP_MINUTES) / 60.0;
            double s = 1 - (1 - wakeS) * Math.exp(-(t - wake) / TAU_RISE);
            double value = circadian(t, in.usualMidpoint()) + dip(t, in.usualMidpoint()) + inertia(t, wake)
                    + caffeine(t, in.drinks()) + RECOVERY_EFFECT * in.recoveryDeviation() - s;
            points.add(toScale(value));
        }
        int peak = peakIndex(points);
        int dip = dipIndex(points);
        return new Forecast(fromMin, STEP_MINUTES, points, peak, dip);
    }

    /**
     * Sleep pressure at the last wake-up: starts from the steady state at the wake-up before the first night and walks
     * the nights in order. A night that starts before the previous wake-up (overlapping data) starts at that wake-up.
     */
    static double pressureAtWake(List<Night> nights) {
        double s = S_STEADY_WAKE;
        double awakeSince = nights.getFirst().start() - 16;
        for (Night night : nights) {
            double start = Math.max(night.start(), awakeSince);
            double end = Math.max(night.end(), start);
            s = 1 - (1 - s) * Math.exp(-(start - awakeSince) / TAU_RISE);
            s = s * Math.exp(-(end - start) / TAU_DECAY);
            awakeSince = end;
        }
        return s;
    }

    static double circadian(double t, double midpoint) {
        return CIRCADIAN_AMPLITUDE * Math.cos(2 * Math.PI * (t - midpoint - CIRCADIAN_PEAK_AFTER_MIDPOINT) / 24);
    }

    static double dip(double t, double midpoint) {
        // The dip is on the circle of 24 hours: take the nearest occurrence.
        double offset = t - midpoint - DIP_AFTER_MIDPOINT;
        offset = offset - 24 * Math.round(offset / 24);
        double z = offset / DIP_WIDTH;
        return -DIP_DEPTH * Math.exp(-0.5 * z * z);
    }

    static double inertia(double t, double wake) {
        return t < wake ? -INERTIA : -INERTIA * Math.exp(-(t - wake) / INERTIA_TAU);
    }

    /** Sum of the drinks taken before `t`, each with a peak of `CAFFEINE_EFFECT × dose`, capped. */
    static double caffeine(double t, List<Drink> drinks) {
        double e = CAFFEINE_TAU_ELIMINATION;
        double a = CAFFEINE_TAU_ABSORPTION;
        double peakTime = Math.log(e / a) * e * a / (e - a);
        double norm = Math.exp(-peakTime / e) - Math.exp(-peakTime / a);
        double total = 0;
        for (Drink drink : drinks) {
            double dt = t - drink.at();
            if (dt > 0) {
                total += CAFFEINE_EFFECT * drink.dose() * (Math.exp(-dt / e) - Math.exp(-dt / a)) / norm;
            }
        }
        return Math.min(total, CAFFEINE_CAP);
    }

    static int toScale(double value) {
        return (int) Math.clamp(Math.round(100 * (value - SCALE_LOW) / SCALE_SPAN), 0, 100);
    }

    /** The highest point from one hour after waking up (first one on a tie). */
    static int peakIndex(List<Integer> points) {
        int from = Math.min(60 / STEP_MINUTES, points.size() - 1);
        int best = from;
        for (int i = from; i < points.size(); i++) {
            if (points.get(i) > points.get(best)) {
                best = i;
            }
        }
        return best;
    }

    /**
     * The lowest point between 4 hours after waking up and 4 hours before bedtime, if it is at least
     * {@link #DIP_PROMINENCE} points below the highest point before it (from one hour after waking up) and after it.
     */
    static int dipIndex(List<Integer> points) {
        int margin = 4 * 60 / STEP_MINUTES;
        int from = margin;
        int to = points.size() - 1 - margin;
        if (to <= from) {
            return -1;
        }
        int low = from;
        for (int i = from; i <= to; i++) {
            if (points.get(i) < points.get(low)) {
                low = i;
            }
        }
        int before = 0;
        for (int i = 60 / STEP_MINUTES; i < low; i++) {
            before = Math.max(before, points.get(i));
        }
        int after = 0;
        for (int i = low + 1; i < points.size(); i++) {
            after = Math.max(after, points.get(i));
        }
        int value = points.get(low);
        return before - value >= DIP_PROMINENCE && after - value >= DIP_PROMINENCE ? low : -1;
    }
}
