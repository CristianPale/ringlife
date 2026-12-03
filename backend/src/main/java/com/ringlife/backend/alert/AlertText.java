package com.ringlife.backend.alert;

import com.ringlife.backend.i18n.Texts;

/**
 * Number and «in a row» wording for the alert texts. Numbers follow the language of the texts (decimal comma in
 * Italian, point in English, real minus sign); the «in a row» phrases are whole texts per streak (`alert.inARow.*`),
 * so Italian keeps its ordinals and elisions. The one-argument helpers are Italian.
 */
final class AlertText {

    private AlertText() {}

    /** The minus sign used in the UI (U+2212), not the hyphen. */
    static final char MINUS = Texts.MINUS;

    /** «+0,6», «−12», «0»: sign always shown, decimal comma, at most `decimals` decimals. */
    static String signed(double value, int decimals) {
        return Texts.IT.signed(value, decimals);
    }

    /** «7,5», «7», «94,5»: decimal comma, at most `decimals` decimals, no trailing «,0». */
    static String decimal(double value, int decimals) {
        return Texts.IT.decimal(value, decimals);
    }

    /** «4.000»: thousands with a dot, as in Italian. */
    static String thousands(double value) {
        return Texts.IT.thousands(value);
    }

    /** «la seconda notte di fila», «l'ottava notte di fila», «da 12 notti di fila». For streaks of 2 or more. */
    static String nightsInARow(int streak) {
        return nightsInARow(streak, Texts.IT);
    }

    /** «for the second night in a row», «for 12 nights in a row» in English. For streaks of 2 or more. */
    static String nightsInARow(int streak, Texts t) {
        return streak > 10 ? t.get("alert.inARow.nights.many", streak) : t.get("alert.inARow.night." + streak);
    }

    /** «per il terzo giorno di fila», «per l'ottavo giorno di fila», «da 12 giorni di fila». For streaks of 2 or more. */
    static String daysInARow(int streak) {
        return daysInARow(streak, Texts.IT);
    }

    static String daysInARow(int streak, Texts t) {
        return streak > 10 ? t.get("alert.inARow.days.many", streak) : t.get("alert.inARow.day." + streak);
    }
}
