package com.ringlife.backend.alert;

import java.util.List;
import java.util.Optional;
import java.util.function.Function;

import com.ringlife.backend.compute.Features;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.i18n.Texts;

/**
 * Your own alert rules (ADR 0046): the measures a rule can watch, the comparisons, the allowed values and the name the
 * server writes from the rule. A rule is measure × comparison × amount × days in a row × level × delivery. No free
 * names: a name would end up in the notifications.
 */
final class CustomCatalog {

    private CustomCatalog() {}

    /** At most this many rules per device. */
    static final int MAX_RULES = 20;

    static final String ABOVE_AVERAGE = "above_average";
    static final String BELOW_AVERAGE = "below_average";
    static final String ABOVE = "above";
    static final String BELOW = "below";
    static final List<String> COMPARISONS = List.of(ABOVE_AVERAGE, BELOW_AVERAGE, ABOVE, BELOW);

    static final List<String> LEVELS = List.of(AlertCatalog.ATTENTION, AlertCatalog.HIGH);

    /** «N days in a row»: 1-7. */
    static final AlertCatalog.DaysRange DAYS = new AlertCatalog.DaysRange(1, 7);

    /** N deviations from your average for the comparisons with it. */
    static final ValueRange DEVIATIONS = new ValueRange(1, 3, 0.5);

    /** Id prefix: `custom-` and 8 hexadecimal characters. */
    static final String ID_PREFIX = "custom-";

    /** Allowed values of an amount, in the measure's unit, with the step the app offers. */
    record ValueRange(double min, double max, double step) {

        /** Inside the range and on a step from `min` (with a tolerance for binary fractions). */
        boolean accepts(double value) {
            if (!Double.isFinite(value) || value < min - 1e-9 || value > max + 1e-9) {
                return false;
            }
            double steps = (value - min) / step;
            return Math.abs(steps - Math.rint(steps)) < 1e-6;
        }
    }

    /**
     * A measure. `unit` is a unit code (`bpm`, `ms`, `h`, `points`, `steps`, texts `unit.*`), null when the value has no
     * unit to show. `night` measures belong to the night that ends on the day (evaluated only when that night is over,
     * `FinishedNights`), the others to a whole day (evaluated only on finished days, never today). `average`: it can be
     * compared with your average. `value`: the range of a value comparison, or null when only your average makes sense.
     * `decimals`: of the amounts and values in the texts; -1 writes them with thousands separators (steps).
     *
     * <p>Texts (ADR 0054), in `custom.metric.<id>.*`: `name`; `suffix`, after the amount in the rule name (may be empty);
     * `value`, the value of a day in the event body; `difference`, its difference from your median (only the measures
     * with an average).
     */
    record Metric(
            String id,
            String unit,
            boolean night,
            boolean average,
            ValueRange value,
            String route,
            Function<DayResults, Double> reader,
            String feature,
            int decimals) {

        String name(Texts t) {
            return t.get("custom.metric." + id + ".name");
        }

        /** The unit for the app, or null. */
        String unit(Texts t) {
            return unit == null ? null : t.get("unit." + unit);
        }

        /** «3.000», «6,5», «70»: an amount as the rule name and the body write it. */
        String amountText(double amount, Texts t) {
            return decimals < 0 ? t.thousands(amount) : t.decimal(amount, decimals);
        }

        /** The amount followed by the unit suffix of the rule name: «6,5 ore», «25 ms», «3.000». */
        String amountWithSuffix(double amount, Texts t) {
            String suffix = t.get("custom.metric." + id + ".suffix");
            return amountText(amount, t) + (suffix.isEmpty() ? "" : " " + suffix);
        }

        String valueText(double value, Texts t) {
            return t.get("custom.metric." + id + ".value", amountText(value, t));
        }

        String differenceText(double difference, Texts t) {
            return t.get("custom.metric." + id + ".difference", t.signed(difference, Math.max(0, decimals)));
        }

        /** The value of the day in the measure's unit, or null. */
        Double valueOf(DayResults results) {
            return results == null ? null : reader.apply(results);
        }

        /** The deviation of the day from your average, or null (no average for the measure, or calibration). */
        Double deviationOf(DayResults results) {
            return results == null || feature == null ? null : results.deviations().get(feature);
        }

        boolean allows(String comparison) {
            return switch (comparison) {
                case ABOVE_AVERAGE, BELOW_AVERAGE -> average;
                case ABOVE, BELOW -> value != null;
                default -> false;
            };
        }
    }

    private static final String RECOVERY_PAGE = "/indici/recupero";
    private static final String SLEEP_PAGE = "/tabs/sonno";
    private static final String MOVEMENT_PAGE = "/indici/movimento";
    private static final String STRESS_PAGE = "/indici/stress";

    static final List<Metric> METRICS = List.of(
            new Metric("resting_hr", "bpm", true, true, new ValueRange(30, 120, 1), RECOVERY_PAGE,
                    r -> r.features().get(Features.RESTING_HR), Features.RESTING_HR, 0),
            new Metric("hrv", "ms", true, true, new ValueRange(5, 200, 1), RECOVERY_PAGE,
                    r -> r.features().get(Features.HRV_NIGHT), Features.HRV_NIGHT, 0),
            new Metric("temperature", null, true, true, null, RECOVERY_PAGE,
                    r -> r.features().get(Features.TEMP_NIGHT), Features.TEMP_NIGHT, 1),
            new Metric("spo2", null, true, true, null, SLEEP_PAGE,
                    r -> r.features().get(Features.SPO2_MEDIAN), Features.SPO2_MEDIAN, 1),
            new Metric("sleep_hours", "h", true, false, new ValueRange(2, 12, 0.5), SLEEP_PAGE,
                    r -> r.features().get(Features.ASLEEP_MIN) == null ? null : r.features().get(Features.ASLEEP_MIN) / 60.0, null, 1),
            new Metric("sleep_debt", "h", true, false, new ValueRange(1, 20, 0.5), SLEEP_PAGE,
                    r -> r.metrics().get("sleep_debt"), null, 1),
            new Metric("sleep_score", "points", true, false, new ValueRange(0, 100, 1), SLEEP_PAGE,
                    r -> score(r, "sleep"), null, 0),
            new Metric("recovery_score", "points", true, false, new ValueRange(0, 100, 1), RECOVERY_PAGE,
                    r -> score(r, "recovery"), null, 0),
            new Metric("stress_score", "points", false, false, new ValueRange(0, 100, 1), STRESS_PAGE,
                    r -> score(r, "stress"), null, 0),
            new Metric("movement_score", "points", false, false, new ValueRange(0, 100, 1), MOVEMENT_PAGE,
                    r -> score(r, "movement"), null, 0),
            new Metric("steps", "steps", false, false, new ValueRange(500, 30000, 500), MOVEMENT_PAGE,
                    r -> r.features().get(Features.STEPS), null, -1));

    static Optional<Metric> metric(String id) {
        return METRICS.stream().filter(m -> m.id().equals(id)).findFirst();
    }

    /** A rule of the user, as stored. `amount`: N deviations with your average, the value in the measure's unit otherwise. */
    record Rule(
            String id,
            String metric,
            String comparison,
            double amount,
            int days,
            String level,
            String delivery,
            boolean enabled) {}

    static boolean withAverage(String comparison) {
        return ABOVE_AVERAGE.equals(comparison) || BELOW_AVERAGE.equals(comparison);
    }

    static boolean upwards(String comparison) {
        return ABOVE_AVERAGE.equals(comparison) || ABOVE.equals(comparison);
    }

    /**
     * The name the server writes from the rule (ADR 0046), also shown by the app as a live preview: «Passi sotto 3.000»,
     * «Debito di sonno sopra 6,5 ore», «Battito a riposo sopra la tua media di 1,5 scostamenti», then « per N notti di
     * fila» (night measures) or « per N giorni di fila» only when N is more than 1.
     */
    static String name(Rule rule) {
        return name(rule, Texts.IT);
    }

    /** The name in the language of `t` («Steps below 3,000 for 3 days in a row»). */
    static String name(Rule rule, Texts t) {
        Metric metric = metric(rule.metric()).orElseThrow();
        String amount = withAverage(rule.comparison())
                ? t.get(rule.amount() == 1.0 ? "custom.name.average.one" : "custom.name.average.other", t.decimal(rule.amount(), 1))
                : metric.amountWithSuffix(rule.amount(), t);
        String name = t.get(upwards(rule.comparison()) ? "custom.name.above" : "custom.name.below", metric.name(t), amount);
        if (rule.days() > 1) {
            name = t.get(metric.night() ? "custom.name.nights" : "custom.name.days", name, rule.days());
        }
        return name;
    }

    private static Double score(DayResults results, String kind) {
        Integer value = results.scores().get(kind);
        return value == null ? null : value.doubleValue();
    }
}
