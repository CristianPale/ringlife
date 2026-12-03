package com.ringlife.backend.plugin;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Component;

import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;
import com.ringlife.backend.plugin.PluginManifest.Field;
import com.ringlife.backend.weather.UvReading;

/**
 * Vitamina D (ADR 0031): dall'indice UV di Home Assistant e dal fototipo, quanti minuti al sole bastano per la
 * vitamina D e dopo quanti si rischia la scottatura. Stime da formule generali (docs/scores.md), non misure: l'anello
 * non vede il sole. Suggerimenti di abitudine, non consigli medici.
 */
@Component
class VitaminDPlugin implements Plugin {

    static final String ID = "vitamin-d";

    /** Dose eritemale minima per fototipo da 1 a 6, in J/m² (docs/scores.md). Valori iniziali tipici, non misure. */
    static final int[] MED_J_M2 = {200, 250, 300, 450, 600, 1000};

    /** Quota della dose eritemale minima che basta alla vitamina D, con viso e braccia scoperti. Regola pratica iniziale. */
    static final double VITAMIN_D_SHARE = 0.25;

    /** Sotto questo indice la pelle produce poca vitamina D. */
    static final double MIN_USEFUL_UV = 3;

    /** Gli indici della tabella. */
    static final int[] TABLE_UV = {3, 5, 7, 9};

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final Map<Language, PluginManifest> manifests = PluginManifest.byLanguage(t -> new PluginManifest(
            ID,
            t.get("vitaminD.name"),
            t.get("vitaminD.description"),
            "1",
            List.of(t.get("vitaminD.requires")),
            List.of(Field.integer("skinType", t.get("vitaminD.field.skinType"), 3, 1, 6)),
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

    /** Minuti al sole per arrivare alla dose eritemale minima: UV 1 = 0,025 W/m², cioè 1,5 J/m² al minuto. */
    static double minutesToBurn(double uv, int skinType) {
        return MED_J_M2[skinType - 1] / (1.5 * uv);
    }

    static double minutesForVitaminD(double uv, int skinType) {
        return VITAMIN_D_SHARE * minutesToBurn(uv, skinType);
    }

    /** Arrotonda come si direbbe a voce: al minuto sotto i 10, ai 5 minuti sopra. */
    static long rough(double minutes) {
        return minutes < 10 ? Math.max(1, Math.round(minutes)) : 5 * Math.round(minutes / 5);
    }

    @Override
    public PluginResult evaluate(PluginContext context, LocalDate day) {
        Texts t = context.texts();
        int skinType = context.intConfig("skinType");
        ZoneId zone = context.zone();
        Instant dayStart = day.atStartOfDay(zone).toInstant();
        Instant dayEnd = day.plusDays(1).atStartOfDay(zone).toInstant();
        Instant until = context.now().isBefore(dayEnd) ? context.now() : dayEnd;
        Optional<UvReading> today = peak(context.uv().between(dayStart, until));
        Optional<UvReading> yesterday = peak(context.uv().between(day.minusDays(1).atStartOfDay(zone).toInstant(), dayStart));

        if (today.isEmpty() && yesterday.isEmpty()) {
            return new PluginResult(
                    List.of(new Card.Text(t.get("vitaminD.name"), t.get("vitaminD.noUv"))),
                    List.of());
        }

        // Il riferimento: il picco più alto tra ieri e oggi finora. Al mattino l'UV è basso, ieri dice di più.
        boolean fromToday = today.isPresent() && (yesterday.isEmpty() || today.get().index() >= yesterday.get().index());
        UvReading reference = fromToday ? today.get() : yesterday.get();
        String source = t.get(fromToday ? "vitaminD.source.today" : "vitaminD.source.yesterday");
        double uv = reference.index();

        List<Card> cards = new ArrayList<>();
        PluginResult.Headline headline;
        if (uv < MIN_USEFUL_UV) {
            headline = PluginResult.Headline.of(t.get("vitaminD.headline.low"));
            cards.add(new Card.Text(
                    t.get("vitaminD.low.title"), t.get("vitaminD.low.body", format(uv, t), source, format(MIN_USEFUL_UV, t))));
        } else {
            headline = PluginResult.Headline.of(t.get("vitaminD.headline.minutes", rough(minutesForVitaminD(uv, skinType))));
            cards.add(new Card.Text(
                    t.get("vitaminD.minutes.title"),
                    t.get("vitaminD.minutes.body", format(uv, t), source, skinType, rough(minutesForVitaminD(uv, skinType)),
                            rough(minutesToBurn(uv, skinType)))));
        }
        cards.add(new Card.ListCard(
                t.get("vitaminD.uv"),
                List.of(
                        new Card.Row(t.get("vitaminD.uv.yesterday"), describe(yesterday, zone, t)),
                        new Card.Row(t.get("vitaminD.uv.today"), describe(today, zone, t)),
                        new Card.Row(t.get("vitaminD.skinType"), String.valueOf(skinType)))));
        List<Card.Row> table = new ArrayList<>();
        for (int value : TABLE_UV) {
            table.add(new Card.Row(
                    "UV " + value,
                    t.get("vitaminD.table.row", rough(minutesForVitaminD(value, skinType)), rough(minutesToBurn(value, skinType)))));
        }
        cards.add(new Card.ListCard(t.get("vitaminD.table.title", skinType), table));
        cards.add(new Card.Text(null, t.get("vitaminD.note")));
        return new PluginResult(cards, List.of(), List.of(), headline);
    }

    private static Optional<UvReading> peak(List<UvReading> readings) {
        return readings.stream().max(Comparator.comparingDouble(UvReading::index));
    }

    private static String describe(Optional<UvReading> reading, ZoneId zone, Texts t) {
        return reading
                .map(r -> t.get("vitaminD.reading", format(r.index(), t), TIME.format(r.at().atZone(zone))))
                .orElse(t.get("vitaminD.noReading"));
    }

    /** «5» o «4,5». */
    static String format(double value) {
        return format(value, Texts.IT);
    }

    /** «5», «4,5» in Italian, «4.5» in English. */
    static String format(double value, Texts t) {
        double rounded = Math.round(value * 10) / 10.0;
        return rounded == Math.rint(rounded)
                ? String.valueOf((long) rounded)
                : t.fixed(rounded, 1);
    }
}
