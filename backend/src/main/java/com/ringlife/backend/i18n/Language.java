package com.ringlife.backend.i18n;

import java.util.Locale;
import java.util.Optional;

/**
 * The languages the server writes in (ADR 0054): Italian, the starting language and the default, and English. Each has
 * the locale its numbers and dates use: `en` is British English (day before month, 24-hour clock, decimal point).
 */
public enum Language {
    IT("it", Locale.ITALY),
    EN("en", Locale.UK);

    private final String code;
    private final Locale locale;

    Language(String code, Locale locale) {
        this.code = code;
        this.locale = locale;
    }

    /** The code stored on the device and sent by the app: `it` or `en`. */
    public String code() {
        return code;
    }

    public Locale locale() {
        return locale;
    }

    /** The language of a stored code; Italian for a missing or unknown one. */
    public static Language ofCode(String code) {
        return fromTag(code).orElse(IT);
    }

    /**
     * The language of an `Accept-Language` header: the primary tag of its first range (`en-GB,en;q=0.9` is English).
     * Empty for a missing header or any language other than Italian and English: the caller keeps what it had.
     */
    public static Optional<Language> fromAcceptLanguage(String header) {
        if (header == null || header.isBlank()) {
            return Optional.empty();
        }
        String first = header.split(",", 2)[0].split(";", 2)[0].trim();
        return fromTag(first);
    }

    private static Optional<Language> fromTag(String tag) {
        if (tag == null) {
            return Optional.empty();
        }
        String primary = tag.trim().split("[-_]", 2)[0].toLowerCase(Locale.ROOT);
        for (Language language : values()) {
            if (language.code.equals(primary)) {
                return Optional.of(language);
            }
        }
        return Optional.empty();
    }
}
