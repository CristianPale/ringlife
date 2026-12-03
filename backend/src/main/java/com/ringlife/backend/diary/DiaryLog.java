package com.ringlife.backend.diary;

import java.util.List;

/**
 * Il diario in sola lettura per chi lo consuma fuori dal sync (i plugin, ADR 0014): bevande, cefalee e risposte
 * «Energia» (ADR 0052), mai il testo delle note. Gli istanti sono millisecondi UTC.
 */
public interface DiaryLog {

    /**
     * Una voce di caffeina (`caffeine`) o alcol (`alcohol`). `drink` e' la bevanda (`coffee`, `tea`, `energy`, `wine`...),
     * null se chi legge non la conosce.
     */
    record Drink(long ts, String kind, String drink) {
        public Drink(long ts, String kind) {
            this(ts, kind, null);
        }
    }

    /** Un episodio di cefalea. `end` e' null finche' e' aperto; `peak` e' l'intensita' massima del registro; `medicationCount` le assunzioni. */
    record Headache(long start, Long end, int intensity, int peak, int medicationCount) {}

    /**
     * I dettagli di un episodio per il report al medico (ADR 0019): sintomi, lato, come sono andati i farmaci e le cause
     * indicate, con i codici del diario. Mai le note libere. `start` lo collega all'episodio.
     */
    record HeadacheDetails(long start, List<String> symptoms, String location, String medicationHelp, List<String> causes) {}

    /** Una risposta «Energia» del diario (ADR 0052): livello percepito da 1 (molto bassa) a 5 (molto alta). */
    record EnergyReport(long ts, int level) {}

    /** Le bevande con `from <= ts < to`, in ordine di istante. */
    List<Drink> drinks(String deviceId, long fromMs, long toMs);

    /** Le cefalee iniziate con `from <= start < to`, in ordine di inizio. */
    List<Headache> headaches(String deviceId, long fromMs, long toMs);

    /** I dettagli delle cefalee iniziate con `from <= start < to`, in ordine di inizio. */
    List<HeadacheDetails> headacheDetails(String deviceId, long fromMs, long toMs);

    /** Le risposte «Energia» con `from <= ts < to`, in ordine di istante. Nessuna, se chi legge non le conosce. */
    default List<EnergyReport> energyReports(String deviceId, long fromMs, long toMs) {
        return List.of();
    }

    /** Il dispositivo ha registrato almeno una voce di caffeina o alcol da `fromMs`? Distingue «niente» da «non lo segna». */
    boolean hasDrinkEntriesSince(String deviceId, long fromMs);
}
