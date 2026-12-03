package com.ringlife.backend.plugin;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.ringlife.backend.compute.Features;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.diary.DiaryLog;
import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;
import com.ringlife.backend.plugin.PluginManifest.Field;
import com.ringlife.backend.score.Baseline;

/**
 * Energia prevista (ADR 0052): la curva dell'energia di oggi, dal risveglio all'orario abituale di coricarsi, con il
 * picco e il calo. Il modello e' in {@link EnergyModel}; qui si raccolgono gli ingressi (notti, orario abituale,
 * caffeina, Recupero) e si confrontano le previsioni con le risposte «Energia» del diario. Orari fissi, mai un «adesso»:
 * l'app sceglie il prossimo evento con l'orologio del telefono.
 */
@Component
class EnergyPlugin implements Plugin {

    static final String ID = "energy";
    /** Notti simulate per la pressione del sonno, oggi compresa. */
    static final int NIGHTS = 7;
    /** Giorni di risposte «Energia» confrontati con la previsione. */
    static final int REPORT_DAYS = 30;
    /** Una previsione da qui in su e' «alta» nel confronto con le risposte. */
    static final int HIGH = 60;
    /** Risposte minime per ognuno dei due gruppi del confronto. */
    static final int MIN_REPORTS = 3;

    private static final Map<String, Double> DOSES = Map.of("coffee", 1.0, "energy", 0.8, "other", 0.6, "tea", 0.5);

    private final Map<Language, PluginManifest> manifests = PluginManifest.byLanguage(t -> new PluginManifest(
            ID,
            t.get("energy.name"),
            t.get("energy.description"),
            "1",
            List.of(t.get("index.sleep"), t.get("index.recovery"), t.get("energy.requires.diary")),
            List.of(
                    Field.time("wakeTime", t.get("field.wakeTime"), "07:00"),
                    Field.time("bedtime", t.get("field.bedtime"), "23:00")),
            List.of(),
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
        Map<LocalDate, DayResults> history = new HashMap<>();
        LocalDate from = day.minusDays(REPORT_DAYS + Baseline.WINDOW_DAYS + NIGHTS);
        for (DayResults d : context.history().days(context.deviceId(), from, day)) {
            history.put(d.day(), d);
        }

        Day today = inputs(context, day, history);
        EnergyModel.Forecast forecast = EnergyModel.forecast(today.inputs());

        List<Card.Mark> marks = new ArrayList<>();
        if (forecast.dip() >= 0) {
            marks.add(new Card.Mark(forecast.minuteAt(forecast.dip()), t.get("energy.dip")));
        }
        marks.add(new Card.Mark(forecast.minuteAt(forecast.peak()), t.get("energy.peak")));

        String caption = t.get("energy.caption");
        if (!today.nightFromRing()) {
            caption += " " + t.get("energy.caption.noNight");
        }

        List<Card> cards = new ArrayList<>();
        cards.add(new Card.Curve(t.get("energy.curve"), forecast.fromMin(), forecast.stepMin(), forecast.points(), marks, caption));

        List<Card.Row> rows = new ArrayList<>();
        rows.add(new Card.Row(t.get(today.nightFromRing() ? "energy.wake" : "field.wakeTime"), Hhmm.format(forecast.fromMin())));
        if (forecast.dip() >= 0) {
            rows.add(new Card.Row(t.get("energy.dip"), at(forecast, forecast.dip(), t)));
        }
        rows.add(new Card.Row(t.get("energy.peak"), at(forecast, forecast.peak(), t)));
        rows.add(new Card.Row(t.get("energy.bedtime"), Hhmm.format(forecast.minuteAt(forecast.points().size() - 1))));
        cards.add(new Card.ListCard(t.get("energy.today"), rows));

        cards.add(new Card.Text(
                t.get("energy.drivers.title"),
                t.get("energy.drivers.body") + (forecast.dip() >= 0 ? " " + t.get("energy.drivers.dip") : "")));

        cards.add(comparison(context, day, history));

        return new PluginResult(cards, List.of(), List.of(), PluginResult.Headline.of(headline(forecast, t)));
    }

    /** «Calo verso le 14:15 · picco alle 16:45», o solo il picco. */
    static String headline(EnergyModel.Forecast forecast) {
        return headline(forecast, Texts.IT);
    }

    static String headline(EnergyModel.Forecast forecast, Texts t) {
        String peak = Hhmm.format(forecast.minuteAt(forecast.peak()));
        return forecast.dip() >= 0
                ? t.get("energy.headline.dipAndPeak", Hhmm.format(forecast.minuteAt(forecast.dip())), peak)
                : t.get("energy.headline.peak", peak);
    }

    private static String at(EnergyModel.Forecast forecast, int index, Texts t) {
        return t.get("energy.at", Hhmm.format(forecast.minuteAt(index)), forecast.points().get(index));
    }

    /** Gli ingressi del modello per un giorno, e se la notte di quel giorno e' arrivata dall'anello. */
    record Day(EnergyModel.Inputs inputs, boolean nightFromRing) {}

    static Day inputs(PluginContext context, LocalDate day, Map<LocalDate, DayResults> history) {
        double[] usual = usualSleep(context, day, history);
        double usualStart = usual[0];
        double usualEnd = usual[1];

        List<EnergyModel.Night> nights = new ArrayList<>();
        boolean nightFromRing = false;
        for (int back = NIGHTS - 1; back >= 0; back--) {
            LocalDate d = day.minusDays(back);
            DayResults results = history.get(d);
            Double start = results == null ? null : results.features().get(Features.SLEEP_START_MIN);
            Double end = results == null ? null : results.features().get(Features.SLEEP_END_MIN);
            boolean real = start != null && end != null && end > start;
            double offset = -24.0 * back;
            nights.add(real
                    ? new EnergyModel.Night(offset + start / 60, offset + end / 60)
                    : new EnergyModel.Night(offset + usualStart / 60, offset + usualEnd / 60));
            if (back == 0) {
                nightFromRing = real;
            }
        }

        double midpoint = (usualStart + usualEnd) / 2 / 60;
        double bedtime = (usualStart + Hhmm.DAY_MINUTES) / 60;
        return new Day(
                new EnergyModel.Inputs(nights, midpoint, bedtime, drinks(context, day), recoveryDeviation(day, history)),
                nightFromRing);
    }

    /**
     * Inizio e fine del sonno abituale in minuti dopo la mezzanotte del giorno del risveglio: le mediane del giorno, o
     * del giorno piu' recente che le ha, altrimenti i parametri del plugin (che seguono Obiettivi).
     */
    private static double[] usualSleep(PluginContext context, LocalDate day, Map<LocalDate, DayResults> history) {
        for (int back = 0; back <= Baseline.WINDOW_DAYS; back++) {
            DayResults results = history.get(day.minusDays(back));
            if (results != null) {
                Double start = results.medians().get(Features.SLEEP_START_MIN);
                Double end = results.medians().get(Features.SLEEP_END_MIN);
                if (start != null && end != null && end > start) {
                    return new double[] {start, end};
                }
            }
        }
        int wake = Hhmm.minutes(context.timeConfig("wakeTime"));
        int bed = Hhmm.minutes(context.timeConfig("bedtime"));
        // Coricarsi prima di mezzanotte vale come negativo (23:00 = -60); dopo mezzanotte, ma prima del risveglio, resta positivo.
        int start = bed >= wake ? bed - Hhmm.DAY_MINUTES : bed;
        return new double[] {start, wake};
    }

    private static List<EnergyModel.Drink> drinks(PluginContext context, LocalDate day) {
        ZoneId zone = context.zone();
        long from = day.atStartOfDay(zone).toInstant().toEpochMilli();
        long to = day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
        List<EnergyModel.Drink> drinks = new ArrayList<>();
        for (DiaryLog.Drink drink : context.diary().drinks(context.deviceId(), from, to)) {
            if ("caffeine".equals(drink.kind())) {
                double dose = DOSES.getOrDefault(drink.drink() == null ? "coffee" : drink.drink(), DOSES.get("other"));
                drinks.add(new EnergyModel.Drink(hoursAfterMidnight(drink.ts(), day, zone), dose));
            }
        }
        return drinks;
    }

    /** Scostamento del Recupero di oggi dalla mediana dei 28 giorni prima; 0 senza Recupero o senza media. */
    private static double recoveryDeviation(LocalDate day, Map<LocalDate, DayResults> history) {
        DayResults today = history.get(day);
        Integer value = today == null ? null : today.scores().get("recovery");
        if (value == null) {
            return 0;
        }
        List<Double> before = new ArrayList<>();
        for (int back = Baseline.WINDOW_DAYS; back >= 1; back--) {
            DayResults d = history.get(day.minusDays(back));
            Integer score = d == null ? null : d.scores().get("recovery");
            if (score != null) {
                before.add(score.doubleValue());
            }
        }
        return Baseline.of(before, Features.SCORE_MIN_SPREAD).map(b -> b.deviation(value)).orElse(0.0);
    }

    private static double hoursAfterMidnight(long ts, LocalDate day, ZoneId zone) {
        return (ts - day.atStartOfDay(zone).toInstant().toEpochMilli()) / 3_600_000.0;
    }

    /**
     * Le risposte «Energia» degli ultimi 30 giorni confrontate con la previsione di quel momento: risposta media con
     * previsione alta (da 60) e con previsione sotto 60.
     */
    private Card comparison(PluginContext context, LocalDate day, Map<LocalDate, DayResults> history) {
        Texts t = context.texts();
        ZoneId zone = context.zone();
        long from = day.minusDays(REPORT_DAYS - 1).atStartOfDay(zone).toInstant().toEpochMilli();
        long to = day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
        List<DiaryLog.EnergyReport> reports = context.diary().energyReports(context.deviceId(), from, to);

        Map<LocalDate, EnergyModel.Forecast> forecasts = new HashMap<>();
        List<Integer> high = new ArrayList<>();
        List<Integer> low = new ArrayList<>();
        for (DiaryLog.EnergyReport report : reports) {
            ZonedDateTime local = Instant.ofEpochMilli(report.ts()).atZone(zone);
            LocalDate reportDay = local.toLocalDate();
            EnergyModel.Forecast forecast = forecasts.computeIfAbsent(
                    reportDay, d -> EnergyModel.forecast(inputs(context, d, history).inputs()));
            Integer predicted = forecast.valueAt(local.getHour() * 60 + local.getMinute());
            if (predicted != null) {
                (predicted >= HIGH ? high : low).add(report.level());
            }
        }

        String title = t.get("energy.answers");
        int counted = high.size() + low.size();
        if (high.size() < MIN_REPORTS || low.size() < MIN_REPORTS) {
            String body = counted == 0
                    ? t.get("energy.answers.none")
                    : t.get("energy.answers.few", counted, MIN_REPORTS, HIGH);
            return new Card.Text(title, body);
        }
        return new Card.ListCard(title, List.of(
                new Card.Row(t.get("energy.answers.count"), String.valueOf(counted)),
                new Card.Row(t.get("energy.answers.high", HIGH), t.get("energy.answers.outOf5", average(high, t))),
                new Card.Row(t.get("energy.answers.low", HIGH), t.get("energy.answers.outOf5", average(low, t)))));
    }

    /** Media con una cifra decimale e la virgola: «3,8». */
    static String average(List<Integer> levels) {
        return average(levels, Texts.IT);
    }

    /** One decimal, with the decimal separator of the language: «3,8» or «3.8». */
    static String average(List<Integer> levels, Texts t) {
        double mean = levels.stream().mapToInt(Integer::intValue).average().orElse(0);
        return t.fixed(mean, 1);
    }
}
