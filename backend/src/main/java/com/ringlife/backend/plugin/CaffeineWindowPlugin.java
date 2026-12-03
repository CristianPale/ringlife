package com.ringlife.backend.plugin;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.ringlife.backend.diary.DiaryLog;
import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;
import com.ringlife.backend.plugin.PluginManifest.Field;

/**
 * Finestra caffeina (ADR 0016): dall'orario di risveglio e dall'obiettivo di sonno, quando conviene iniziare e
 * quando smettere. Orari fissi, mai un «adesso»: un risultato si salva e invecchia.
 */
@Component
class CaffeineWindowPlugin implements Plugin {

    static final String ID = "caffeine-window";

    private final Map<Language, PluginManifest> manifests = PluginManifest.byLanguage(t -> new PluginManifest(
            ID,
            t.get("caffeine.name"),
            t.get("caffeine.description"),
            "1",
            List.of(t.get("caffeine.requires")),
            List.of(
                    Field.time("wakeTime", t.get("field.wakeTime"), "07:00"),
                    Field.integer("sleepGoalHours", t.get("caffeine.field.sleepGoalHours"), 8, 5, 10),
                    Field.integer("delayMinutes", t.get("caffeine.field.delayMinutes"), 90, 0, 180),
                    Field.integer("cutoffHours", t.get("caffeine.field.cutoffHours"), 8, 4, 12)),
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
        int wake = Hhmm.minutes(context.timeConfig("wakeTime"));
        int goal = context.intConfig("sleepGoalHours") * 60;
        int start = wake + context.intConfig("delayMinutes");
        int bedtime = wake + Hhmm.DAY_MINUTES - goal;
        int stop = bedtime - context.intConfig("cutoffHours") * 60;

        if (stop <= start) {
            return new PluginResult(
                    List.of(new Card.Text(t.get("caffeine.name"), t.get("caffeine.empty.body"))),
                    List.of(),
                    List.of(),
                    PluginResult.Headline.attention(t.get("caffeine.empty.headline")));
        }

        List<Card> cards = new ArrayList<>();
        cards.add(new Card.ListCard(
                t.get("caffeine.name"),
                List.of(
                        new Card.Row(t.get("caffeine.from"), Hhmm.format(start)),
                        new Card.Row(t.get("caffeine.until"), Hhmm.format(stop)),
                        new Card.Row(t.get("caffeine.bedtime"), Hhmm.format(bedtime)))));
        cards.add(new Card.Text(
                null, t.get("caffeine.note", context.intConfig("delayMinutes"), context.intConfig("cutoffHours"))));

        List<PluginResult.Insight> insights = new ArrayList<>();
        Integer last = lastCaffeineToday(context, day);
        if (last != null && last > stop) {
            String text = t.get("caffeine.late.text", Hhmm.format(last), Hhmm.format(stop));
            cards.add(new Card.Text(null, text));
            insights.add(new PluginResult.Insight("info", t.get("caffeine.late.title"), text));
        }
        return new PluginResult(cards, insights, List.of(), PluginResult.Headline.of(window(start, stop)));
    }

    /** "08:30 – 15:00": start and stop as on the card, en dash with spaces. */
    static String window(int start, int stop) {
        return Hhmm.format(start) + " – " + Hhmm.format(stop);
    }

    /** Minuti dopo la mezzanotte locale dell'ultima caffeina registrata oggi, null se non ce n'e'. */
    private static Integer lastCaffeineToday(PluginContext context, LocalDate day) {
        ZoneId zone = context.zone();
        long from = day.atStartOfDay(zone).toInstant().toEpochMilli();
        long to = day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
        return context.diary().drinks(context.deviceId(), from, to).stream()
                .filter(d -> "caffeine".equals(d.kind()))
                .map(DiaryLog.Drink::ts)
                .max(Long::compare)
                .map(ts -> {
                    var local = Instant.ofEpochMilli(ts).atZone(zone);
                    return local.getHour() * 60 + local.getMinute();
                })
                .orElse(null);
    }
}
