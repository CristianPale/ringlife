package com.ringlife.backend.alert;

import static com.ringlife.backend.alert.AlertText.daysInARow;
import static com.ringlife.backend.alert.AlertText.nightsInARow;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.function.Predicate;

import com.ringlife.backend.alert.CustomCatalog.Metric;
import com.ringlife.backend.alert.CustomCatalog.Rule;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.i18n.Texts;

/**
 * The condition of a rule of yours (ADR 0046), as a pure function of the day results already computed, like the
 * built-in rules: no new formula. «N days in a row» means N consecutive days ending on the evaluated day, each meeting
 * the condition ({@link AlertRules#streak}). A comparison with your average is silent while the deviation is missing
 * (calibration). Measures of a whole day (steps, Stress, Movement) never look at today, still in progress; the gate on
 * finished nights is applied by the caller, as for the built-in rules.
 */
final class CustomRules {

    private CustomRules() {}

    static final String SIGNATURE = Texts.IT.get("custom.signature");

    /** Version of the evaluation of your rules, stored with each event like the version of a built-in rule. */
    static final String VERSION = "1";

    /** Evaluates a rule on a day; empty for a measure no longer in the catalogue. `today` is the current local day. */
    static Optional<AlertRules.Draft> evaluate(Rule rule, LocalDate day, AlertRules.Days days, LocalDate today) {
        return evaluate(rule, day, days, today, Texts.IT);
    }

    /** As above, with the texts in the language of `t`. */
    static Optional<AlertRules.Draft> evaluate(Rule rule, LocalDate day, AlertRules.Days days, LocalDate today, Texts t) {
        Optional<Metric> found = CustomCatalog.metric(rule.metric());
        if (found.isEmpty() || !found.get().allows(rule.comparison())) {
            return Optional.empty();
        }
        Metric metric = found.get();
        if (!metric.night() && !day.isBefore(today)) {
            return Optional.empty();
        }
        Predicate<DayResults> condition = condition(rule, metric);
        DayResults results = days.get(day);
        if (results == null || !condition.test(results)) {
            return Optional.empty();
        }
        int streak = AlertRules.streak(day, days, condition);
        if (streak < rule.days()) {
            return Optional.empty();
        }
        return Optional.of(draft(rule, metric, results, streak, t));
    }

    /** Whether a day meets the rule. With your average: at least N deviations, never without a deviation. */
    static Predicate<DayResults> condition(Rule rule, Metric metric) {
        double amount = rule.amount();
        return switch (rule.comparison()) {
            case CustomCatalog.ABOVE_AVERAGE -> r -> {
                Double d = metric.deviationOf(r);
                return d != null && d >= amount;
            };
            case CustomCatalog.BELOW_AVERAGE -> r -> {
                Double d = metric.deviationOf(r);
                return d != null && d <= -amount;
            };
            case CustomCatalog.ABOVE -> r -> {
                Double v = metric.valueOf(r);
                return v != null && v > amount;
            };
            case CustomCatalog.BELOW -> r -> {
                Double v = metric.valueOf(r);
                return v != null && v < amount;
            };
            default -> r -> false;
        };
    }

    /**
     * Title with the problem («Passi sotto 3.000 da 3 giorni», «Battito a riposo sopra il tuo solito da 2 notti»), body
     * with the value of the day and the run, ending with «Avviso creato da te.».
     */
    private static AlertRules.Draft draft(Rule rule, Metric metric, DayResults results, int streak, Texts t) {
        boolean up = CustomCatalog.upwards(rule.comparison());
        boolean average = CustomCatalog.withAverage(rule.comparison());
        Double value = metric.valueOf(results);

        String title = t.get(up ? "custom.name.above" : "custom.name.below", metric.name(t),
                average ? t.get("custom.title.usual") : metric.amountWithSuffix(rule.amount(), t));
        if (streak >= 2) {
            title = t.get(metric.night() ? "custom.title.nights" : "custom.title.days", title, streak);
        }

        StringBuilder body = new StringBuilder();
        Double difference = null;
        Double median = results.medians().get(metric.feature() == null ? "" : metric.feature());
        if (average) {
            difference = difference(metric, results, value, median);
            body.append(difference == null
                    ? t.get(up ? "alert.aboveAverage" : "alert.belowAverage")
                    : t.get("custom.body.versusAverage", metric.differenceText(difference, t)));
        } else {
            body.append(t.get(up ? "custom.body.above" : "custom.body.below", metric.valueText(value, t),
                    metric.amountText(rule.amount(), t)));
        }
        if (streak >= 2) {
            body.append(metric.night() ? ", " + nightsInARow(streak, t) : " " + daysInARow(streak, t));
        }
        body.append(". ").append(t.get("custom.signature"));

        Map<String, Object> values = new LinkedHashMap<>();
        values.put("metric", rule.metric());
        values.put("comparison", rule.comparison());
        values.put("amount", rule.amount());
        values.put("days", rule.days());
        values.put("streak", streak);
        if (value != null) {
            values.put("value", round(value, 2));
        }
        if (average) {
            values.put("deviation", round(metric.deviationOf(results), 2));
            if (difference != null) {
                values.put("difference", round(difference, 2));
            }
        }
        return new AlertRules.Draft(title, body.toString(), values, null);
    }

    /** Value minus your median; for the temperature the stored night deviation in °C when there is one. */
    private static Double difference(Metric metric, DayResults results, Double value, Double median) {
        if ("temperature".equals(metric.id()) && results.metrics().get("temp_deviation") != null) {
            return results.metrics().get("temp_deviation");
        }
        return value == null || median == null ? null : value - median;
    }

    private static double round(double value, int decimals) {
        double scale = Math.pow(10, decimals);
        return Math.round(value * scale) / scale;
    }
}
