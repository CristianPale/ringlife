package com.ringlife.backend.i18n;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.EnumMap;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import java.util.TreeSet;

/**
 * The texts the server writes for the user, in one language (ADR 0054): `i18n/messages_<code>.properties`, UTF-8, read
 * once. Placeholders are `{0}`, `{1}`… replaced as they are, with no `MessageFormat` (Italian apostrophes stay plain):
 * numbers go in already formatted with {@link #decimal}, {@link #thousands} and the like. Pure: no request, no Spring,
 * so night jobs, alerts, pushes and tests pass the language explicitly.
 *
 * <p>Home Assistant entities never use this class with a language other than Italian: they are a contract with the home
 * project.
 */
public final class Texts {

    /** The minus sign used in the UI (U+2212), not the hyphen. */
    public static final char MINUS = '−';

    private static final Map<Language, Texts> ALL = load();

    public static final Texts IT = ALL.get(Language.IT);
    public static final Texts EN = ALL.get(Language.EN);

    private final Language language;
    private final Properties messages;

    private Texts(Language language, Properties messages) {
        this.language = language;
        this.messages = messages;
    }

    public static Texts of(Language language) {
        return ALL.get(language == null ? Language.IT : language);
    }

    public Language language() {
        return language;
    }

    public Locale locale() {
        return language.locale();
    }

    /** The text of `key` with its placeholders filled. A key missing in this language falls back to Italian. */
    public String get(String key, Object... args) {
        String text = find(key);
        if (text == null) {
            throw new IllegalArgumentException("Missing text: " + key);
        }
        return fill(text, args);
    }

    /** Like {@link #get}, or null when no language has the key. */
    public String getOrNull(String key, Object... args) {
        String text = find(key);
        return text == null ? null : fill(text, args);
    }

    public boolean has(String key) {
        return find(key) != null;
    }

    /** The keys of this language, for the tests that keep the two files aligned. */
    public Set<String> keys() {
        return Collections.unmodifiableSet(new TreeSet<>(messages.stringPropertyNames()));
    }

    /** The raw text of a key in this language only, or null. */
    public String raw(String key) {
        return messages.getProperty(key);
    }

    private String find(String key) {
        String text = messages.getProperty(key);
        if (text == null && language != Language.IT) {
            text = IT.messages.getProperty(key);
        }
        return text;
    }

    private static String fill(String text, Object[] args) {
        if (args == null || args.length == 0) {
            return text;
        }
        String out = text;
        for (int i = 0; i < args.length; i++) {
            out = out.replace("{" + i + "}", String.valueOf(args[i]));
        }
        return out;
    }

    // --- numbers ---

    /** «7,5» / «7.5», «7», «−3»: at most `decimals` decimals, no trailing zeros, real minus sign. */
    public String decimal(double value, int decimals) {
        String text = String.format(locale(), "%." + decimals + "f", value);
        char separator = language == Language.IT ? ',' : '.';
        if (decimals > 0 && text.indexOf(separator) >= 0) {
            text = text.replaceAll("0+$", "");
            if (text.charAt(text.length() - 1) == separator) {
                text = text.substring(0, text.length() - 1);
            }
        }
        return text.startsWith("-") ? MINUS + text.substring(1) : text;
    }

    /** Exactly `decimals` decimals: «3,8» / «3.8». */
    public String fixed(double value, int decimals) {
        return String.format(locale(), "%." + decimals + "f", value);
    }

    /** «+0,6», «−12», «0»: sign always shown, at most `decimals` decimals. */
    public String signed(double value, int decimals) {
        String magnitude = decimal(Math.abs(value), decimals);
        if (magnitude.equals(decimal(0, decimals))) {
            return magnitude;
        }
        return (value < 0 ? String.valueOf(MINUS) : "+") + magnitude;
    }

    /** «4.000» in Italian, «4,000» in English. */
    public String thousands(double value) {
        return String.format(locale(), "%,d", Math.round(value));
    }

    private static Map<Language, Texts> load() {
        Map<Language, Texts> all = new EnumMap<>(Language.class);
        for (Language language : Language.values()) {
            String path = "/i18n/messages_" + language.code() + ".properties";
            Properties properties = new Properties();
            try (InputStream in = Texts.class.getResourceAsStream(path)) {
                if (in == null) {
                    throw new IllegalStateException("Missing " + path);
                }
                try (Reader reader = new InputStreamReader(in, StandardCharsets.UTF_8)) {
                    properties.load(reader);
                }
            } catch (IOException e) {
                throw new IllegalStateException("Cannot read " + path, e);
            }
            all.put(language, new Texts(language, properties));
        }
        return all;
    }
}
