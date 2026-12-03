package com.ringlife.backend.plugin;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.ringlife.backend.compute.Features;
import com.ringlife.backend.compute.History;
import com.ringlife.backend.compute.History.DayResults;
import com.ringlife.backend.diary.DiaryLog;

/** Energia prevista (ADR 0052). Giornate sintetiche. */
class EnergyPluginTest {

    private static final ZoneId ZONE = ZoneId.of("Europe/Rome");
    private static final LocalDate TODAY = LocalDate.of(2026, 11, 30);
    private static final Instant NOW = Instant.parse("2026-11-30T09:00:00Z");

    private final EnergyPlugin plugin = new EnergyPlugin();

    private static DiaryLog diary(List<DiaryLog.Drink> drinks, List<DiaryLog.EnergyReport> reports) {
        return new DiaryLog() {
            @Override
            public List<Drink> drinks(String deviceId, long fromMs, long toMs) {
                return drinks.stream().filter(d -> d.ts() >= fromMs && d.ts() < toMs).toList();
            }

            @Override
            public List<EnergyReport> energyReports(String deviceId, long fromMs, long toMs) {
                return reports.stream().filter(r -> r.ts() >= fromMs && r.ts() < toMs).toList();
            }

            @Override
            public List<Headache> headaches(String deviceId, long fromMs, long toMs) {
                return List.of();
            }

            @Override
            public List<HeadacheDetails> headacheDetails(String deviceId, long fromMs, long toMs) {
                return List.of();
            }

            @Override
            public boolean hasDrinkEntriesSince(String deviceId, long fromMs) {
                return !drinks.isEmpty();
            }
        };
    }

    private static History history(List<DayResults> days) {
        return (device, from, to) -> days.stream().filter(d -> !d.day().isBefore(from) && !d.day().isAfter(to)).toList();
    }

    /** Una notte da `start` a `end` (minuti dopo la mezzanotte del risveglio), con le mediane dell'orario abituale. */
    private static DayResults night(LocalDate day, double start, double end, Integer recovery) {
        Map<String, Integer> scores = recovery == null ? Map.of() : Map.of("recovery", recovery);
        return new DayResults(day, scores, Map.of(),
                Map.of(Features.SLEEP_START_MIN, start, Features.SLEEP_END_MIN, end), Map.of(),
                Map.of(Features.SLEEP_START_MIN, -60.0, Features.SLEEP_END_MIN, 420.0), Map.of());
    }

    private PluginResult run(List<DayResults> days, List<DiaryLog.Drink> drinks, List<DiaryLog.EnergyReport> reports) {
        PluginContext context = new PluginContext(
                "dev", TODAY, NOW, ZONE, plugin.manifest().complete(Map.of()), history(days), diary(drinks, reports));
        return plugin.evaluate(context, TODAY);
    }

    private static List<DayResults> usualWeek() {
        List<DayResults> days = new ArrayList<>();
        for (int back = 6; back >= 0; back--) {
            days.add(night(TODAY.minusDays(back), -60, 420, null));
        }
        return days;
    }

    private static Card.Curve curve(PluginResult result) {
        return result.cards().stream().filter(Card.Curve.class::isInstance).map(Card.Curve.class::cast).findFirst().orElseThrow();
    }

    private static <T extends Card> T card(PluginResult result, Class<T> type, String title) {
        return result.cards().stream().filter(type::isInstance).map(type::cast)
                .filter(c -> title.equals(c instanceof Card.ListCard l ? l.title() : c instanceof Card.Text t ? t.title() : null))
                .findFirst().orElseThrow();
    }

    private static long at(LocalDate day, int hour, int minute) {
        return day.atTime(hour, minute).atZone(ZONE).toInstant().toEpochMilli();
    }

    @Test
    void isADailyPluginWithLinkedWakeAndBedtime() {
        assertThat(plugin.manifest().cadence()).isEqualTo(PluginManifest.DAILY);
        assertThat(plugin.manifest().config()).extracting(PluginManifest.Field::key).containsExactly("wakeTime", "bedtime");
    }

    @Test
    void aUsualWeekGivesTheCurveFromWakeUpToBedtimeWithDipAndPeak() {
        PluginResult result = run(usualWeek(), List.of(), List.of());
        Card.Curve curve = curve(result);
        assertThat(curve.fromMin()).isEqualTo(420);
        assertThat(curve.stepMin()).isEqualTo(15);
        assertThat(curve.fromMin() + (curve.points().size() - 1) * curve.stepMin()).isEqualTo(23 * 60);
        assertThat(curve.marks()).extracting(Card.Mark::label).containsExactly("Calo", "Picco");
        assertThat(curve.caption()).contains("non una misura").doesNotContain("non è ancora arrivata");
        assertThat(result.headline().value()).startsWith("Calo verso le 1").contains(" · picco alle ");
        assertThat(result.headline().tone()).isNull();
    }

    @Test
    void withoutTonightTheCurveStartsAtTheUsualWakeUpAndSaysSo() {
        List<DayResults> days = new ArrayList<>(usualWeek());
        days.removeLast();
        PluginResult result = run(days, List.of(), List.of());
        assertThat(curve(result).fromMin()).isEqualTo(420);
        assertThat(curve(result).caption()).contains("non è ancora arrivata dall'anello");
        assertThat(card(result, Card.ListCard.class, "Oggi").rows().getFirst().label()).isEqualTo("Risveglio abituale");
    }

    @Test
    void withNoDataAtAllTheParametersGiveTheUsualSleep() {
        PluginResult result = run(List.of(), List.of(), List.of());
        assertThat(curve(result).fromMin()).isEqualTo(420);
        assertThat(curve(result).fromMin() + (curve(result).points().size() - 1) * 15).isEqualTo(23 * 60);
    }

    @Test
    void aLateWakeUpTodayMovesTheStart() {
        List<DayResults> days = new ArrayList<>(usualWeek());
        days.removeLast();
        days.add(night(TODAY, 60, 570, null));
        assertThat(curve(run(days, List.of(), List.of())).fromMin()).isEqualTo(570);
    }

    @Test
    void coffeeLoggedTodayRaisesTheAfternoon() {
        int without = curve(run(usualWeek(), List.of(), List.of())).points().get(28);
        int with = curve(run(usualWeek(), List.of(new DiaryLog.Drink(at(TODAY, 13, 0), "caffeine", "coffee")), List.of()))
                .points().get(28);
        assertThat(with).isGreaterThan(without);
        // L'alcol non conta.
        assertThat(curve(run(usualWeek(), List.of(new DiaryLog.Drink(at(TODAY, 13, 0), "alcohol", "wine")), List.of()))
                .points().get(28)).isEqualTo(without);
    }

    @Test
    void aRecoveryBelowYourMeanLowersTheCurve() {
        List<DayResults> days = new ArrayList<>();
        for (int back = 20; back >= 1; back--) {
            days.add(night(TODAY.minusDays(back), -60, 420, 70 + back % 3));
        }
        List<DayResults> low = new ArrayList<>(days);
        low.add(night(TODAY, -60, 420, 50));
        List<DayResults> usual = new ArrayList<>(days);
        usual.add(night(TODAY, -60, 420, 71));
        assertThat(curve(run(low, List.of(), List.of())).points().get(20))
                .isLessThan(curve(run(usual, List.of(), List.of())).points().get(20));
    }

    @Test
    void withoutAnswersTheCardSaysHowToGiveThem() {
        Card.Text text = card(run(usualWeek(), List.of(), List.of()), Card.Text.class, "Le tue risposte");
        assertThat(text.body()).contains("Registra › Energia");
    }

    @Test
    void answersAreComparedWithTheForecastOfTheirMoment() {
        List<DiaryLog.EnergyReport> reports = new ArrayList<>();
        for (int back = 0; back < 3; back++) {
            // Al risveglio la previsione e' bassa (sotto 60), nel pomeriggio alta.
            reports.add(new DiaryLog.EnergyReport(at(TODAY.minusDays(back), 7, 0), 2));
            reports.add(new DiaryLog.EnergyReport(at(TODAY.minusDays(back), 16, 30), 4));
        }
        reports.add(new DiaryLog.EnergyReport(at(TODAY.minusDays(1), 3, 0), 1)); // di notte: fuori dalla curva
        Card.ListCard list = card(run(usualWeek(), List.of(), reports), Card.ListCard.class, "Le tue risposte");
        assertThat(list.rows()).extracting(Card.Row::value).containsExactly("6", "4,0 su 5", "2,0 su 5");
    }

    @Test
    void fewAnswersAreCountedButNotCompared() {
        List<DiaryLog.EnergyReport> reports = List.of(new DiaryLog.EnergyReport(at(TODAY, 16, 30), 4));
        Card.Text text = card(run(usualWeek(), List.of(), reports), Card.Text.class, "Le tue risposte");
        assertThat(text.body()).startsWith("Risposte negli ultimi 30 giorni: 1.");
    }

    @Test
    void theHeadlineNamesOnlyThePeakWithoutADip() {
        EnergyModel.Forecast flat = new EnergyModel.Forecast(420, 15, List.of(50, 60, 70), 2, -1);
        assertThat(EnergyPlugin.headline(flat)).isEqualTo("Picco alle 07:30");
        EnergyModel.Forecast dip = new EnergyModel.Forecast(420, 15, List.of(50, 60, 40, 70), 3, 2);
        assertThat(EnergyPlugin.headline(dip)).isEqualTo("Calo verso le 07:30 · picco alle 07:45");
    }
}
