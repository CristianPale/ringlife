package com.ringlife.backend.plugin;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.ringlife.backend.compute.Features;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;

/**
 * Jet lag sociale (ADR 0031): quanto il punto medio del sonno dei fine settimana si sposta rispetto a quello dei giorni
 * di lavoro, nelle ultime 4 settimane. Una notte appartiene al giorno del risveglio: sabato e domenica sono i giorni
 * liberi. Suggerimenti di abitudine, non consigli medici.
 */
@Component
class SocialJetlagPlugin implements Plugin {

    static final String ID = "social-jetlag";

    /** Giorni guardati, oggi compreso. */
    static final int WINDOW_DAYS = 28;

    static final int MIN_FREE_NIGHTS = 2;
    static final int MIN_WORK_NIGHTS = 3;

    /** Da qui il livello è «medio», e da `HIGH_MINUTES` «alto». Soglie iniziali. */
    static final int MEDIUM_MINUTES = 60;
    static final int HIGH_MINUTES = 120;

    private final Map<Language, PluginManifest> manifests = PluginManifest.byLanguage(t -> new PluginManifest(
            ID,
            t.get("jetlag.name"),
            t.get("jetlag.description"),
            "1",
            List.of(t.get("jetlag.requires")),
            List.of(),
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
        List<Double> free = new ArrayList<>();
        List<Double> work = new ArrayList<>();
        for (DayResults d : context.history().days(context.deviceId(), day.minusDays(WINDOW_DAYS - 1), day)) {
            Double midpoint = d.features().get(Features.MIDPOINT_MIN);
            if (midpoint == null) {
                continue;
            }
            DayOfWeek weekday = d.day().getDayOfWeek();
            (weekday == DayOfWeek.SATURDAY || weekday == DayOfWeek.SUNDAY ? free : work).add(midpoint);
        }

        if (free.size() < MIN_FREE_NIGHTS || work.size() < MIN_WORK_NIGHTS) {
            return new PluginResult(
                    List.of(new Card.Text(
                            t.get("jetlag.name"), t.get("jetlag.few", MIN_FREE_NIGHTS, MIN_WORK_NIGHTS, free.size(), work.size()))),
                    List.of());
        }

        double freeMid = median(free);
        double workMid = median(work);
        long shift = Math.round(Hhmm.circularDiff(freeMid, workMid));
        long size = Math.abs(shift);
        String level = t.get(size >= HIGH_MINUTES ? "jetlag.level.high" : size >= MEDIUM_MINUTES ? "jetlag.level.medium" : "jetlag.level.low");

        List<Card> cards = new ArrayList<>();
        cards.add(new Card.ListCard(
                t.get("jetlag.name"),
                List.of(
                        new Card.Row(t.get("jetlag.midpoint.work"), Hhmm.format(Math.round(workMid))),
                        new Card.Row(t.get("jetlag.midpoint.free"), Hhmm.format(Math.round(freeMid))),
                        new Card.Row(t.get("jetlag.difference"), difference(shift, t)),
                        new Card.Row(t.get("jetlag.level"), level),
                        new Card.Row(t.get("jetlag.nights"), t.get("jetlag.nights.value", work.size(), free.size())))));
        if (size < MEDIUM_MINUTES) {
            cards.add(new Card.Text(t.get("jetlag.stable.title"), t.get("jetlag.stable.body")));
        } else if (shift > 0) {
            cards.add(new Card.Text(t.get("jetlag.later.title"), t.get("jetlag.later.body", duration(size))));
        } else {
            cards.add(new Card.Text(t.get("jetlag.earlier.title"), t.get("jetlag.earlier.body", duration(size))));
        }
        cards.add(new Card.Text(null, t.get("jetlag.note")));
        return new PluginResult(cards, List.of(), List.of(), headline(shift, t));
    }

    /** The difference as on the card ("1 h 10 più tardi", "40 min prima"); the high level asks for a look. */
    static PluginResult.Headline headline(long shift) {
        return headline(shift, Texts.IT);
    }

    static PluginResult.Headline headline(long shift, Texts t) {
        if (shift == 0) {
            return PluginResult.Headline.of(t.get("jetlag.headline.none"));
        }
        return PluginResult.Headline.of(difference(shift, t), Math.abs(shift) >= HIGH_MINUTES);
    }

    /** «1 h 05 più tardi», «20 min prima», «nessuna». */
    static String difference(long minutes) {
        return difference(minutes, Texts.IT);
    }

    static String difference(long minutes, Texts t) {
        if (minutes == 0) {
            return t.get("jetlag.difference.none");
        }
        return t.get(minutes > 0 ? "jetlag.difference.later" : "jetlag.difference.earlier", duration(Math.abs(minutes)));
    }

    /** «40 min» o «1 h 05». */
    static String duration(long minutes) {
        return minutes < 60 ? minutes + " min" : (minutes / 60) + " h " + String.format("%02d", minutes % 60);
    }

    private static double median(List<Double> values) {
        List<Double> sorted = values.stream().sorted().toList();
        int n = sorted.size();
        return n % 2 == 1 ? sorted.get(n / 2) : (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2;
    }
}
