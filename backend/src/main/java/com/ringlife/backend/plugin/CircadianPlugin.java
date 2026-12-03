package com.ringlife.backend.plugin;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.ringlife.backend.compute.Features;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;
import com.ringlife.backend.plugin.PluginManifest.Field;

/**
 * Allineamento circadiano (ADR 0016): quanto il punto medio del sonno delle ultime 7 notti si scosta da quello che
 * ti sei dato come obiettivo, e quanto cambia da una notte all'altra. Suggerimenti di abitudine, non consigli medici.
 */
@Component
class CircadianPlugin implements Plugin {

    static final String ID = "circadian";

    /** Notti minime con il sonno registrato per valutare. */
    static final int MIN_NIGHTS = 4;

    /** Ritardo del punto medio da cui si suggerisce di anticipare, in minuti. */
    static final int LATE_MINUTES = 30;

    /** Variazione tra le notti da cui si suggerisce di tenere orari piu' fissi, in minuti. */
    static final int VARIATION_MINUTES = 60;

    private final Map<Language, PluginManifest> manifests = PluginManifest.byLanguage(t -> new PluginManifest(
            ID,
            t.get("circadian.name"),
            t.get("circadian.description"),
            "1",
            List.of(t.get("circadian.requires")),
            List.of(
                    Field.time("bedtime", t.get("field.bedtime"), "23:00"),
                    Field.time("wakeTime", t.get("field.wakeTime"), "07:00")),
            List.of(),
            PluginManifest.WEEKLY));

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
        int bedtime = Hhmm.minutes(context.timeConfig("bedtime"));
        int wake = Hhmm.minutes(context.timeConfig("wakeTime"));
        int duration = Math.floorMod(wake - bedtime, Hhmm.DAY_MINUTES);
        // Il punto medio nelle stesse coordinate della feature: minuti dopo la mezzanotte del giorno del risveglio.
        double target = wake - duration / 2.0;

        List<DayResults> days = context.history().days(context.deviceId(), day.minusDays(6), day);
        List<Double> diffs = days.stream()
                .map(d -> d.features().get(Features.MIDPOINT_MIN))
                .filter(m -> m != null)
                .map(m -> Hhmm.circularDiff(m, target))
                .toList();

        if (diffs.size() < MIN_NIGHTS) {
            return new PluginResult(
                    List.of(new Card.Text(t.get("circadian.name"), t.get("circadian.few", MIN_NIGHTS, diffs.size()))),
                    List.of());
        }

        double mean = diffs.stream().mapToDouble(Double::doubleValue).average().orElseThrow();
        double variation = Math.sqrt(diffs.stream().mapToDouble(d -> (d - mean) * (d - mean)).average().orElseThrow());
        long shift = Math.round(mean);

        List<Card> cards = new ArrayList<>();
        days.stream()
                .filter(d -> d.scores().containsKey("sleep_regularity"))
                .reduce((first, second) -> second)
                .ifPresent(d -> {
                    int value = d.scores().get("sleep_regularity");
                    cards.add(new Card.Score(
                            t.get("circadian.regularity"), value, value >= 85 ? "ottimo" : value >= 70 ? "buono" : "attenzione",
                            t.get("circadian.regularity.caption")));
                });
        cards.add(new Card.ListCard(
                t.get("circadian.midpoint"),
                List.of(
                        new Card.Row(t.get("circadian.midpoint.average"), Hhmm.format(Math.round(target + mean))),
                        new Card.Row(t.get("circadian.midpoint.target"), Hhmm.format(Math.round(target))),
                        new Card.Row(t.get("circadian.midpoint.shift"), signed(shift) + " min"),
                        new Card.Row(t.get("circadian.midpoint.variation"), Math.round(variation) + " min"),
                        new Card.Row(t.get("circadian.midpoint.nights"), String.valueOf(diffs.size())))));

        if (shift >= LATE_MINUTES) {
            cards.add(new Card.Text(t.get("circadian.late.title"), t.get("circadian.late.body", shift)));
        }
        if (variation >= VARIATION_MINUTES) {
            cards.add(new Card.Text(t.get("circadian.steady.title"), t.get("circadian.steady.body", Math.round(variation))));
        }
        cards.add(new Card.Text(null, t.get("circadian.note")));
        return new PluginResult(cards, List.of(), List.of(), headline(shift, t));
    }

    /**
     * "In linea" when the midpoint is on target, otherwise the shift as on the card ("+25 min dall'obiettivo"). A late
     * shift that gets the advice card asks for a look.
     */
    static PluginResult.Headline headline(long shift) {
        return headline(shift, Texts.IT);
    }

    static PluginResult.Headline headline(long shift, Texts t) {
        if (shift == 0) {
            return PluginResult.Headline.of(t.get("circadian.headline.onTarget"));
        }
        return PluginResult.Headline.of(t.get("circadian.headline.shift", signed(shift)), shift >= LATE_MINUTES);
    }

    private static String signed(long minutes) {
        return String.format(Locale.ROOT, "%+d", minutes).replace('-', '−');
    }
}
