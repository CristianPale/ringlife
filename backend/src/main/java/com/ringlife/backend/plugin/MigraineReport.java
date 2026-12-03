package com.ringlife.backend.plugin;

import java.time.LocalDate;
import java.util.List;

import com.ringlife.backend.i18n.Texts;

/**
 * I dati del riepilogo delle cefalee (ADR 0015) e del report per il medico (ADR 0019). Un solo calcolo
 * ({@code MigrainePlugin.reportData}) per le card del telefono e per il PDF: stessi numeri, stessi criteri.
 */
public final class MigraineReport {

    private MigraineReport() {}

    /**
     * @param summary {@code null} senza cefalee nel periodo
     * @param recurrences vuote sotto i 5 episodi o se nessuna condizione ricorre abbastanza
     */
    public record Data(LocalDate from, LocalDate to, int days, Summary summary, List<EpisodeRow> episodes, List<Recurrence> recurrences) {}

    /** {@code averageDurationMin} e' {@code null} se nessun episodio e' chiuso. */
    public record Summary(
            int episodes, int headacheDays, int peakMax, double peakAverage, int medicationDays, int medicationIntakes, Long averageDurationMin) {}

    /** Un episodio, dal diario. Sintomi, lato, efficacia e cause sono i codici del diario; mai le note libere. */
    public record EpisodeRow(
            long start,
            Long end,
            int peak,
            List<String> symptoms,
            String location,
            int medicationCount,
            String medicationHelp,
            List<String> causes) {}

    /**
     * Una condizione scattata nei giorni con cefalea molto piu' spesso che negli altri: numeri assoluti, mai una percentuale
     * sola. `label` is in the language of the context that computed it.
     */
    public record Recurrence(String label, int headacheTriggered, int headacheEvaluated, int otherTriggered, int otherEvaluated) {
        public String describe() {
            return describe(Texts.IT);
        }

        /** «3 su 5 contro 2 su 20» / «3 of 5 against 2 of 20». */
        public String describe(Texts texts) {
            return texts.get("migraine.recurrence", headacheTriggered, headacheEvaluated, otherTriggered, otherEvaluated);
        }
    }

    public static String symptom(String code) {
        return symptom(code, Texts.IT);
    }

    public static String location(String code) {
        return location(code, Texts.IT);
    }

    public static String help(String code) {
        return help(code, Texts.IT);
    }

    public static String cause(String code) {
        return cause(code, Texts.IT);
    }

    /** The diary code in words, in the language of `texts`; an unknown code as it is. */
    public static String symptom(String code, Texts texts) {
        return word("diary.symptom.", code, texts);
    }

    public static String location(String code, Texts texts) {
        return word("diary.location.", code, texts);
    }

    public static String help(String code, Texts texts) {
        return word("diary.help.", code, texts);
    }

    public static String cause(String code, Texts texts) {
        return word("diary.cause.", code, texts);
    }

    private static String word(String prefix, String code, Texts texts) {
        String text = code == null ? null : texts.getOrNull(prefix + code);
        return text != null ? text : code;
    }
}
