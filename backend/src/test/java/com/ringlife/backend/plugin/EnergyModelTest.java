package com.ringlife.backend.plugin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

/** Modello dell'energia prevista (ADR 0052, docs/scores.md). Giornate sintetiche. */
class EnergyModelTest {

    /** Sette notti dalle 23 alle 7 tranne l'ultima, che dura `lastHours` e finisce alle 7. */
    private static List<EnergyModel.Night> nights(double hours, double lastHours) {
        List<EnergyModel.Night> nights = new ArrayList<>();
        for (int back = 6; back >= 1; back--) {
            nights.add(new EnergyModel.Night(-24.0 * back - 1, -24.0 * back - 1 + hours));
        }
        nights.add(new EnergyModel.Night(7 - lastHours, 7));
        return nights;
    }

    private static EnergyModel.Forecast usual(List<EnergyModel.Drink> drinks, double recovery) {
        return EnergyModel.forecast(new EnergyModel.Inputs(nights(8, 8), 3, 23, drinks, recovery));
    }

    private static int at(EnergyModel.Forecast forecast, int hour, int minute) {
        return forecast.valueAt(hour * 60 + minute);
    }

    @Test
    void theSteadyStateIsSixteenHoursAwakeAndEightAsleep() {
        assertThat(EnergyModel.pressureAtWake(nights(8, 8))).isCloseTo(EnergyModel.S_STEADY_WAKE, within(0.002));
    }

    @Test
    void aUsualDayRunsFromWakeUpToBedtimeEveryQuarterHour() {
        EnergyModel.Forecast forecast = usual(List.of(), 0);
        assertThat(forecast.fromMin()).isEqualTo(7 * 60);
        assertThat(forecast.stepMin()).isEqualTo(15);
        assertThat(forecast.minuteAt(forecast.points().size() - 1)).isEqualTo(23 * 60);
    }

    @Test
    void aUsualDayIsLowAtWakeUpDipsEarlyAfternoonPeaksLateAfternoonAndFallsAtNight() {
        EnergyModel.Forecast forecast = usual(List.of(), 0);
        assertThat(at(forecast, 7, 0)).isEqualTo(36);
        assertThat(at(forecast, 10, 0)).isBetween(65, 75);
        assertThat(forecast.dip()).isNotNegative();
        assertThat(forecast.minuteAt(forecast.dip())).isBetween(13 * 60 + 30, 14 * 60 + 30);
        assertThat(forecast.minuteAt(forecast.peak())).isBetween(16 * 60, 17 * 60 + 30);
        assertThat(forecast.points().get(forecast.peak())).isBetween(74, 82);
        assertThat(at(forecast, 23, 0)).isBetween(25, 35);
    }

    @Test
    void aShortNightLowersTheWholeDay() {
        EnergyModel.Forecast usual = usual(List.of(), 0);
        EnergyModel.Forecast shortNight = EnergyModel.forecast(new EnergyModel.Inputs(nights(8, 5), 3, 23, List.of(), 0));
        for (int i = 4; i < usual.points().size(); i++) {
            assertThat(shortNight.points().get(i)).isLessThan(usual.points().get(i));
        }
        assertThat(at(usual, 12, 0) - at(shortNight, 12, 0)).isBetween(10, 25);
    }

    @Test
    void aWeekOfShortNightsWeighsMoreThanOne() {
        EnergyModel.Forecast one = EnergyModel.forecast(new EnergyModel.Inputs(nights(8, 6), 3, 23, List.of(), 0));
        EnergyModel.Forecast week = EnergyModel.forecast(new EnergyModel.Inputs(nights(6, 6), 3, 23, List.of(), 0));
        assertThat(at(week, 12, 0)).isLessThan(at(one, 12, 0));
    }

    @Test
    void caffeineRaisesTheCurveOnlyAfterItIsTaken() {
        EnergyModel.Forecast none = usual(List.of(), 0);
        EnergyModel.Forecast coffee = usual(List.of(new EnergyModel.Drink(13, 1)), 0);
        assertThat(at(coffee, 12, 45)).isEqualTo(at(none, 12, 45));
        assertThat(at(coffee, 14, 0) - at(none, 14, 0)).isBetween(5, 12);
        assertThat(at(coffee, 22, 0)).isGreaterThan(at(none, 22, 0));
    }

    @Test
    void caffeineHasACap() {
        assertThat(EnergyModel.caffeine(10, List.of(
                new EnergyModel.Drink(8, 1), new EnergyModel.Drink(8.5, 1), new EnergyModel.Drink(9, 1), new EnergyModel.Drink(9.5, 1))))
                .isEqualTo(EnergyModel.CAFFEINE_CAP);
        assertThat(EnergyModel.caffeine(8, List.of(new EnergyModel.Drink(9, 1)))).isZero();
    }

    @Test
    void aRecoveryBelowYourMeanLowersTheCurve() {
        assertThat(at(usual(List.of(), -2), 12, 0)).isLessThan(at(usual(List.of(), 0), 12, 0));
        assertThat(at(usual(List.of(), 2), 12, 0)).isGreaterThan(at(usual(List.of(), 0), 12, 0));
    }

    @Test
    void theRhythmFollowsTheUsualMidpoint() {
        // Chi dorme dall'una alle 9: tutto si sposta di due ore.
        List<EnergyModel.Night> late = new ArrayList<>();
        for (int back = 6; back >= 0; back--) {
            late.add(new EnergyModel.Night(-24.0 * back + 1, -24.0 * back + 9));
        }
        EnergyModel.Forecast forecast = EnergyModel.forecast(new EnergyModel.Inputs(late, 5, 25, List.of(), 0));
        assertThat(forecast.fromMin()).isEqualTo(9 * 60);
        assertThat(forecast.minuteAt(forecast.dip())).isBetween(15 * 60 + 30, 16 * 60 + 30);
    }

    @Test
    void theDayIsAtLeastTwelveAndAtMostTwentyHours() {
        EnergyModel.Forecast early = EnergyModel.forecast(new EnergyModel.Inputs(nights(8, 8), 3, 15, List.of(), 0));
        assertThat(early.minuteAt(early.points().size() - 1)).isEqualTo(19 * 60);
        EnergyModel.Forecast late = EnergyModel.forecast(new EnergyModel.Inputs(nights(8, 8), 3, 40, List.of(), 0));
        assertThat(late.minuteAt(late.points().size() - 1)).isEqualTo(27 * 60);
    }

    @Test
    void aFlatCurveHasNoDip() {
        List<Integer> flat = new ArrayList<>();
        for (int i = 0; i < 65; i++) {
            flat.add(60);
        }
        assertThat(EnergyModel.dipIndex(flat)).isEqualTo(-1);
        assertThat(EnergyModel.peakIndex(flat)).isEqualTo(4);
    }
}
