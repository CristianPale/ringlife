package com.ringlife.backend.plugin;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;

import org.springframework.stereotype.Component;

import com.ringlife.backend.compute.Features;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.diary.DiaryLog;
import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;
import com.ringlife.backend.plugin.PluginManifest.EntityDef;
import com.ringlife.backend.plugin.PluginManifest.Field;

/**
 * Emicrania v1 (ADR 0014): rischio 0-100 come somma di punti per condizione. I pesi sono fissi (cambiarli e'
 * cambiare il modello: nuova versione), le soglie si configurano. Non e' una diagnosi ne' una previsione clinica.
 */
@Component
class MigrainePlugin implements Plugin {

    static final String ID = "migraine";
    static final String ENTITY = "migraine_risk";
    /** The built-in alert rule this plugin feeds (ADR 0045). */
    static final String ALERT_RULE = "migraine-risk";

    /** Meno condizioni valutabili di cosi' e' un numero senza base: non si mostra un punteggio. */
    static final int MIN_EVALUATED = 3;

    /** Finestra del riepilogo, in giorni (ADR 0015). */
    static final int REPORT_DAYS = 30;

    /** Sotto questo numero di cefalee non si cercano ricorrenze: a 3-4 episodi si trova sempre qualcosa. */
    static final int MIN_EPISODES = 5;

    /** Giorni con cefalea, e senza, in cui una condizione deve essere valutabile per confrontarla. */
    static final int MIN_DAYS_TO_COMPARE = 3;

    /** Di quanto la quota dei giorni con cefalea deve superare quella degli altri giorni. */
    static final double MIN_GAP = 0.25;

    /** Giorni con cefalea in cui la condizione deve essere scattata. */
    static final int MIN_TRIGGERED = 2;

    static final int MAX_RECURRENCES = 3;

    /** Headline when too few conditions can be evaluated for a score (Italian; the key is `migraine.noEstimate`). */
    static final String NO_ESTIMATE = Texts.IT.get("migraine.noEstimate");

    /** The Home Assistant entity's name: Italian in every language, a contract with the home project. */
    static final String ENTITY_NAME = "Rischio emicrania";

    /** Una condizione del modello: peso fisso, valutata (ha i dati) e scattata. `label` is in the context's language. */
    record Condition(String id, String label, int points, boolean evaluated, boolean triggered) {}

    /** Il rischio di un giorno e come ci si e' arrivati. */
    record Risk(int score, int evaluated, List<Condition> conditions) {
        boolean pressureEvaluated() {
            return conditions.stream().anyMatch(c -> "pressure_drop".equals(c.id()) && c.evaluated());
        }

        List<Condition> contributors() {
            return conditions.stream().filter(Condition::triggered).sorted((a, b) -> b.points() - a.points()).toList();
        }
    }

    private final Map<Language, PluginManifest> manifests = PluginManifest.byLanguage(t -> new PluginManifest(
            ID,
            t.get("migraine.name"),
            t.get("migraine.description"),
            "3",
            List.of(t.get("requires.dailyScores"), t.get("migraine.requires.diary"), t.get("migraine.requires.pressure")),
            List.of(
                    Field.integer("sleepHours", t.get("migraine.field.sleepHours"), 6, 3, 9),
                    Field.integer("hrvDrop", t.get("migraine.field.hrvDrop"), 1, 1, 3),
                    Field.integer("hrRise", t.get("migraine.field.hrRise"), 1, 1, 3),
                    Field.integer("debtHours", t.get("migraine.field.debtHours"), 4, 1, 12),
                    Field.integer("regularityBelow", t.get("migraine.field.regularityBelow"), 60, 20, 90),
                    Field.integer("tempDeviation", t.get("migraine.field.tempDeviation"), 2, 1, 3),
                    Field.integer("stressPercent", t.get("migraine.field.stressPercent"), 40, 20, 80),
                    Field.integer("caffeineCups", t.get("migraine.field.caffeineCups"), 4, 2, 10),
                    Field.integer("pressureDrop", t.get("migraine.field.pressureDrop"), 6, 2, 15),
                    Field.integer("mediumFrom", t.get("migraine.field.mediumFrom"), 30, 10, 60),
                    Field.integer("highFrom", t.get("migraine.field.highFrom"), 60, 40, 90)),
            List.of(new EntityDef(ENTITY, ENTITY_NAME, "mdi:head-alert", List.of("low", "medium", "high"))),
            PluginManifest.DAILY));

    @Override
    public String id() {
        return ID;
    }

    @Override
    public PluginManifest manifest(Language language) {
        return manifests.get(language);
    }

    @Override
    public PluginResult evaluate(PluginContext context, LocalDate day) {
        Texts t = context.texts();
        Risk today = risk(context, day, context.now());
        Optional<Risk> yesterday = Optional.of(risk(context, day.minusDays(1), day.atStartOfDay(context.zone()).toInstant()))
                .filter(r -> r.evaluated() >= MIN_EVALUATED);

        if (today.evaluated() < MIN_EVALUATED) {
            List<Card> cards = List.of(
                    new Card.Text(
                            t.get("migraine.risk"),
                            t.get("migraine.thin", MIN_EVALUATED, today.evaluated(), today.conditions().size())));
            List<Card> thin = new ArrayList<>(cards);
            thin.addAll(report(context, day));
            thin.add(new Card.Action(t.get("migraine.logHeadache"), "log-headache"));
            return new PluginResult(
                    thin, List.of(), List.of(new PluginResult.EntityState(ENTITY, null, Map.of())),
                    PluginResult.Headline.of(t.get("migraine.noEstimate")));
        }

        int medium = context.intConfig("mediumFrom");
        int high = Math.max(context.intConfig("highFrom"), medium + 1);
        String level = level(today.score(), medium, high);
        List<Condition> contributors = today.contributors();

        List<Card> cards = new ArrayList<>();
        cards.add(new Card.Score(
                t.get("migraine.risk"),
                today.score(),
                zone(level),
                t.get("migraine.score.caption", today.evaluated(), today.conditions().size())
                        + (today.pressureEvaluated() ? "" : " " + t.get("migraine.score.noPressure"))));
        if (!contributors.isEmpty()) {
            cards.add(new Card.ListCard(
                    t.get("migraine.weighs"),
                    contributors.stream().map(c -> new Card.Row(c.label(), "+" + c.points())).toList()));
        }
        yesterday.ifPresent(before -> cards.add(new Card.Text(null, comparison(today.score(), before.score(), t))));
        cards.addAll(report(context, day));
        cards.add(new Card.Action(t.get("migraine.logHeadache"), "log-headache"));

        List<PluginResult.Insight> insights = new ArrayList<>();
        if ("high".equals(level)) {
            insights.add(new PluginResult.Insight(
                    "attenzione",
                    t.get("migraine.high.title"),
                    contributors.isEmpty()
                            ? t.get("migraine.high.body")
                            : t.get("migraine.high.weighs",
                                    String.join(", ", contributors.stream().map(c -> c.label().toLowerCase(t.locale())).toList()))));
        }

        List<Map<String, Object>> contributorAttributes = contributors.stream()
                .map(c -> Map.<String, Object>of("id", c.id(), "points", c.points()))
                .toList();
        Map<String, Object> attributes = new LinkedHashMap<>();
        attributes.put("score", today.score());
        attributes.put("evaluated", today.evaluated());
        attributes.put("contributors", contributorAttributes);
        return new PluginResult(cards, insights, List.of(new PluginResult.EntityState(ENTITY, level, attributes)), headline(level, t))
                .withAlerts("high".equals(level) ? List.of(alert(today.score(), contributors, t)) : List.of());
    }

    /**
     * The alert for a high risk (ADR 0045, rule {@value #ALERT_RULE}): the score, what weighs most and a habit
     * suggestion. Same values as the cards, no new formula; never a diagnosis.
     */
    static PluginResult.Alert alert(int score, List<Condition> contributors) {
        return alert(score, contributors, Texts.IT);
    }

    /** The same, in the language of `t`: the contributors' labels must be in that language too. */
    static PluginResult.Alert alert(int score, List<Condition> contributors, Texts t) {
        List<String> labels = contributors.stream().limit(3).map(c -> c.label().toLowerCase(t.locale())).toList();
        String weighs = labels.isEmpty() ? "" : " " + t.get("migraine.alert.weighs", joined(labels, t));
        Map<String, Object> values = new LinkedHashMap<>();
        values.put("score", score);
        values.put("contributors", contributors.stream().map(Condition::id).toList());
        return new PluginResult.Alert(
                ALERT_RULE,
                t.get("migraine.alert.title"),
                t.get("migraine.alert.score", score) + weighs + " " + t.get("migraine.alert.advice"),
                values);
    }

    /** «a», «a e b», «a, b e c» («a, b and c» in English). */
    private static String joined(List<String> items, Texts t) {
        if (items.size() == 1) {
            return items.get(0);
        }
        return t.get("list.and", String.join(", ", items.subList(0, items.size() - 1)), items.get(items.size() - 1));
    }

    /** "Rischio basso", "Rischio medio" or "Rischio alto"; medium and high ask for a look. */
    static PluginResult.Headline headline(String level) {
        return headline(level, Texts.IT);
    }

    static PluginResult.Headline headline(String level, Texts t) {
        return switch (level) {
            case "high" -> PluginResult.Headline.attention(t.get("migraine.headline.high"));
            case "medium" -> PluginResult.Headline.attention(t.get("migraine.headline.medium"));
            default -> PluginResult.Headline.of(t.get("migraine.headline.low"));
        };
    }

    /** Il rischio di un giorno: la notte che finisce quel giorno, ieri e il diario delle 24 ore fino a `until`. */
    Risk risk(PluginContext context, LocalDate day, Instant until) {
        return risk(context, day, until, context.history().days(context.deviceId(), day.minusDays(1), day), null);
    }

    /**
     * Come sopra, con i risultati gia' letti (`days` contiene almeno ieri e il giorno) e, se si hanno, le bevande gia'
     * lette (`preloadedDrinks`, da filtrare sulla finestra): serve a valutare molti giorni senza rileggere tutto.
     */
    private Risk risk(PluginContext context, LocalDate day, Instant until, List<DayResults> days, List<DiaryLog.Drink> preloadedDrinks) {
        Texts t = context.texts();
        DayResults thisDay = days.stream().filter(d -> d.day().equals(day)).findFirst().orElse(null);
        DayResults before = days.stream().filter(d -> d.day().equals(day.minusDays(1))).findFirst().orElse(null);

        Instant windowEnd = until;
        Instant windowStart = until.minus(Duration.ofHours(24));
        boolean logsDrinks = context.diary().hasDrinkEntriesSince(context.deviceId(), until.minus(Duration.ofDays(14)).toEpochMilli());
        List<DiaryLog.Drink> drinks;
        if (!logsDrinks) {
            drinks = List.of();
        } else if (preloadedDrinks != null) {
            drinks = preloadedDrinks.stream()
                    .filter(d -> d.ts() >= windowStart.toEpochMilli() && d.ts() < windowEnd.toEpochMilli())
                    .toList();
        } else {
            drinks = context.diary().drinks(context.deviceId(), windowStart.toEpochMilli(), windowEnd.toEpochMilli());
        }

        List<Condition> conditions = new ArrayList<>();
        Double asleep = feature(thisDay, Features.ASLEEP_MIN);
        conditions.add(new Condition(
                "short_sleep", t.get("migraine.condition.short_sleep"), 20, asleep != null, asleep != null && asleep < context.intConfig("sleepHours") * 60.0));

        Double hrv = deviation(thisDay, Features.HRV_NIGHT);
        conditions.add(new Condition(
                "low_hrv", t.get("migraine.condition.low_hrv"), 20, hrv != null, hrv != null && hrv <= -context.intConfig("hrvDrop")));

        Double rhr = deviation(thisDay, Features.RESTING_HR);
        conditions.add(new Condition(
                "high_resting_hr", t.get("migraine.condition.high_resting_hr"), 10, rhr != null, rhr != null && rhr >= context.intConfig("hrRise")));

        Double debt = thisDay == null ? null : thisDay.metrics().get("sleep_debt");
        conditions.add(new Condition(
                "sleep_debt", t.get("migraine.condition.sleep_debt"), 10, debt != null, debt != null && debt >= context.intConfig("debtHours")));

        Integer regularity = thisDay == null ? null : thisDay.scores().get("sleep_regularity");
        conditions.add(new Condition(
                "irregular_sleep", t.get("migraine.condition.irregular_sleep"), 10, regularity != null,
                regularity != null && regularity < context.intConfig("regularityBelow")));

        Double temp = deviation(thisDay, Features.TEMP_NIGHT);
        conditions.add(new Condition(
                "temperature", t.get("migraine.condition.temperature"), 5, temp != null,
                temp != null && Math.abs(temp) >= context.intConfig("tempDeviation")));

        Double stress = feature(before, Features.STRESS_HIGH_SHARE);
        conditions.add(new Condition(
                "stress", t.get("migraine.condition.stress"), 10, stress != null, stress != null && stress >= context.intConfig("stressPercent") / 100.0));

        long caffeine = drinks.stream().filter(d -> "caffeine".equals(d.kind())).count();
        conditions.add(new Condition(
                "caffeine", t.get("migraine.condition.caffeine"), 10, logsDrinks, logsDrinks && caffeine >= context.intConfig("caffeineCups")));

        long alcohol = drinks.stream().filter(d -> "alcohol".equals(d.kind())).count();
        conditions.add(new Condition("alcohol", t.get("migraine.condition.alcohol"), 10, logsDrinks, logsDrinks && alcohol >= 1));

        java.util.OptionalDouble pressureChange = context.pressure().change24h(until);
        conditions.add(new Condition(
                "pressure_drop", t.get("migraine.condition.pressure_drop"), 10, pressureChange.isPresent(),
                pressureChange.isPresent() && pressureChange.getAsDouble() <= -context.intConfig("pressureDrop")));

        int score = Math.min(100, conditions.stream().filter(Condition::triggered).mapToInt(Condition::points).sum());
        int evaluated = (int) conditions.stream().filter(Condition::evaluated).count();
        return new Risk(score, evaluated, conditions);
    }

    /** Il riepilogo delle cefalee degli ultimi 30 giorni, con le ricorrenze se ci sono abbastanza episodi (ADR 0015). */
    List<Card> report(PluginContext context, LocalDate day) {
        return cards(reportData(context, day, REPORT_DAYS), context.texts());
    }

    /** Le card del riepilogo: stessi numeri del report al medico, che li prende da {@link #reportData}. */
    private static List<Card> cards(MigraineReport.Data data, Texts t) {
        String title = t.get("migraine.report.title", data.days());
        if (data.summary() == null) {
            return List.of(new Card.Text(title, t.get("migraine.report.none", data.days())));
        }
        MigraineReport.Summary summary = data.summary();
        List<Card.Row> rows = new ArrayList<>();
        rows.add(new Card.Row(t.get("migraine.report.episodes"), String.valueOf(summary.episodes())));
        rows.add(new Card.Row(t.get("migraine.report.days"), String.valueOf(summary.headacheDays())));
        rows.add(new Card.Row(t.get("migraine.report.peak"), t.get("migraine.report.outOf10", summary.peakMax())));
        rows.add(new Card.Row(t.get("migraine.report.medicationDays"), String.valueOf(summary.medicationDays())));
        if (summary.averageDurationMin() != null) {
            long average = summary.averageDurationMin();
            rows.add(new Card.Row(
                    t.get("migraine.report.duration"), (average / 60) + " h " + String.format(Locale.ROOT, "%02d", average % 60) + " min"));
        }
        List<Card> cards = new ArrayList<>();
        cards.add(new Card.ListCard(title, rows));

        if (summary.episodes() < MIN_EPISODES) {
            cards.add(new Card.Text(null, t.get("migraine.report.fewEpisodes", MIN_EPISODES)));
            return cards;
        }
        if (!data.recurrences().isEmpty()) {
            cards.add(new Card.ListCard(
                    t.get("migraine.report.recurrences"),
                    data.recurrences().stream().map(r -> new Card.Row(r.label(), r.describe(t))).toList()));
            cards.add(new Card.Text(null, t.get("migraine.report.caution")));
        }
        return cards;
    }

    /**
     * I dati del riepilogo sugli ultimi `days` giorni fino a `day`, per le card e per il report al medico (ADR 0015, 0019):
     * un solo calcolo, quindi gli stessi numeri e gli stessi criteri. Le note libere non entrano mai.
     */
    MigraineReport.Data reportData(PluginContext context, LocalDate day, int days) {
        LocalDate from = day.minusDays(days - 1L);
        ZoneId zone = context.zone();
        long fromMs = from.atStartOfDay(zone).toInstant().toEpochMilli();
        long toMs = day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
        List<DiaryLog.Headache> episodes = context.diary().headaches(context.deviceId(), fromMs, toMs);
        if (episodes.isEmpty()) {
            return new MigraineReport.Data(from, day, days, null, List.of(), List.of());
        }
        Map<Long, DiaryLog.HeadacheDetails> details = new LinkedHashMap<>();
        for (DiaryLog.HeadacheDetails d : context.diary().headacheDetails(context.deviceId(), fromMs, toMs)) {
            details.put(d.start(), d);
        }

        Set<LocalDate> headacheDays = new TreeSet<>();
        Set<LocalDate> medicationDays = new TreeSet<>();
        int peak = 0;
        long peakSum = 0;
        int intakes = 0;
        long closedMinutes = 0;
        int closed = 0;
        List<MigraineReport.EpisodeRow> rows = new ArrayList<>();
        for (DiaryLog.Headache episode : episodes) {
            LocalDate startDay = Instant.ofEpochMilli(episode.start()).atZone(zone).toLocalDate();
            headacheDays.add(startDay);
            if (episode.medicationCount() > 0) {
                medicationDays.add(startDay);
            }
            intakes += episode.medicationCount();
            peak = Math.max(peak, episode.peak());
            peakSum += episode.peak();
            if (episode.end() != null) {
                closedMinutes += (episode.end() - episode.start()) / 60_000;
                closed++;
            }
            DiaryLog.HeadacheDetails extra = details.get(episode.start());
            rows.add(new MigraineReport.EpisodeRow(
                    episode.start(),
                    episode.end(),
                    episode.peak(),
                    extra == null ? List.of() : extra.symptoms(),
                    extra == null ? null : extra.location(),
                    episode.medicationCount(),
                    extra == null ? null : extra.medicationHelp(),
                    extra == null ? List.of() : extra.causes()));
        }
        MigraineReport.Summary summary = new MigraineReport.Summary(
                episodes.size(),
                headacheDays.size(),
                peak,
                (double) peakSum / episodes.size(),
                medicationDays.size(),
                intakes,
                closed > 0 ? closedMinutes / closed : null);
        List<MigraineReport.Recurrence> recurrences =
                episodes.size() < MIN_EPISODES ? List.of() : recurrences(context, from, day, headacheDays);
        return new MigraineReport.Data(from, day, days, summary, rows, recurrences);
    }

    /** Le condizioni scattate nei giorni con cefalea molto piu' spesso che negli altri (ADR 0015). */
    private List<MigraineReport.Recurrence> recurrences(PluginContext context, LocalDate from, LocalDate day, Set<LocalDate> headacheDays) {
        ZoneId zone = context.zone();
        List<DayResults> history = context.history().days(context.deviceId(), from.minusDays(1), day);
        long drinksFrom = from.atStartOfDay(zone).toInstant().minus(Duration.ofHours(24)).toEpochMilli();
        List<DiaryLog.Drink> drinks = context.diary().drinks(context.deviceId(), drinksFrom, context.now().toEpochMilli());

        Map<String, int[]> counts = new LinkedHashMap<>();
        Map<String, String> labels = new LinkedHashMap<>();
        for (LocalDate date = from; !date.isAfter(day); date = date.plusDays(1)) {
            Instant until = date.equals(day) ? context.now() : date.plusDays(1).atStartOfDay(zone).toInstant();
            Risk risk = risk(context, date, until, history, drinks);
            boolean headache = headacheDays.contains(date);
            for (Condition condition : risk.conditions()) {
                labels.put(condition.id(), condition.label());
                if (!condition.evaluated()) {
                    continue;
                }
                // [giorni con cefalea valutati, scattati, altri giorni valutati, scattati]
                int[] c = counts.computeIfAbsent(condition.id(), k -> new int[4]);
                int offset = headache ? 0 : 2;
                c[offset]++;
                if (condition.triggered()) {
                    c[offset + 1]++;
                }
            }
        }
        record Found(MigraineReport.Recurrence recurrence, double gap) {}
        List<Found> found = new ArrayList<>();
        counts.forEach((id, c) -> {
            if (c[0] < MIN_DAYS_TO_COMPARE || c[2] < MIN_DAYS_TO_COMPARE || c[1] < MIN_TRIGGERED) {
                return;
            }
            double gap = (double) c[1] / c[0] - (double) c[3] / c[2];
            if (gap >= MIN_GAP) {
                found.add(new Found(new MigraineReport.Recurrence(labels.get(id), c[1], c[0], c[3], c[2]), gap));
            }
        });
        found.sort((a, b) -> Double.compare(b.gap(), a.gap()));
        return found.stream().limit(MAX_RECURRENCES).map(Found::recurrence).toList();
    }

    private static Double feature(DayResults day, String name) {
        return day == null ? null : day.features().get(name);
    }

    private static Double deviation(DayResults day, String name) {
        return day == null ? null : day.deviations().get(name);
    }

    private static String level(int score, int medium, int high) {
        return score >= high ? "high" : score >= medium ? "medium" : "low";
    }

    /** Stesse zone dell'app: il nome «rischio» sta nel titolo, la zona dice solo quanto va guardato. */
    private static String zone(String level) {
        return switch (level) {
            case "high" -> "attenzione";
            case "medium" -> "buono";
            default -> "ottimo";
        };
    }

    private static String comparison(int today, int yesterday, Texts t) {
        int change = today - yesterday;
        if (change == 0) {
            return t.get("migraine.compare.same", yesterday);
        }
        return t.get(change > 0 ? "migraine.compare.higher" : "migraine.compare.lower", yesterday, Math.abs(change));
    }
}
