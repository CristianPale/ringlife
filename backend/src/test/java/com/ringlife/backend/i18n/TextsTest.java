package com.ringlife.backend.i18n;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;

/** The server's texts in Italian and English (ADR 0054). */
class TextsTest {

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\d+}");

    private static Set<String> placeholders(String text) {
        Set<String> found = new TreeSet<>();
        Matcher m = PLACEHOLDER.matcher(text);
        while (m.find()) {
            found.add(m.group());
        }
        return found;
    }

    @Test
    void bothLanguagesHaveTheSameKeysAndTheSamePlaceholders() {
        assertThat(Texts.EN.keys()).isEqualTo(Texts.IT.keys());
        for (String key : Texts.IT.keys()) {
            assertThat(placeholders(Texts.EN.raw(key))).as(key).isEqualTo(placeholders(Texts.IT.raw(key)));
        }
    }

    @Test
    void theFilesAreReadAsUtf8AndPlaceholdersAreReplaced() {
        assertThat(Texts.IT.get("index.sleep")).isEqualTo("Sonno");
        assertThat(Texts.EN.get("index.sleep")).isEqualTo("Sleep");
        assertThat(Texts.IT.get("push.fallback")).isEqualTo("Avviso di RingLife");
        assertThat(Texts.EN.get("push.fallback")).isEqualTo("RingLife alert");
        assertThat(Texts.IT.get("push.count", 3)).isEqualTo("3 avvisi");
        assertThat(Texts.EN.get("push.count", 3)).isEqualTo("3 alerts");
        assertThat(Texts.IT.get("pdf.disclaimer")).contains("Non è un documento medico");
        assertThatThrownBy(() -> Texts.EN.get("no.such.key")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void theAcceptLanguageHeaderNamesTheLanguageByItsPrimaryTag() {
        assertThat(Language.fromAcceptLanguage("en-GB,en;q=0.9")).contains(Language.EN);
        assertThat(Language.fromAcceptLanguage("en")).contains(Language.EN);
        assertThat(Language.fromAcceptLanguage("it-IT,it;q=0.9,en;q=0.8")).contains(Language.IT);
        assertThat(Language.fromAcceptLanguage("IT")).contains(Language.IT);
        assertThat(Language.fromAcceptLanguage("fr-FR,en;q=0.5")).isEmpty();
        assertThat(Language.fromAcceptLanguage("")).isEmpty();
        assertThat(Language.fromAcceptLanguage(null)).isEmpty();
        assertThat(Language.ofCode("en")).isEqualTo(Language.EN);
        assertThat(Language.ofCode("xx")).isEqualTo(Language.IT);
    }

    @Test
    void numbersFollowTheLanguage() {
        assertThat(Texts.IT.thousands(4000)).isEqualTo("4.000");
        assertThat(Texts.EN.thousands(4000)).isEqualTo("4,000");
        assertThat(Texts.IT.decimal(94.5, 1)).isEqualTo("94,5");
        assertThat(Texts.EN.decimal(94.5, 1)).isEqualTo("94.5");
        assertThat(Texts.EN.decimal(7.0, 1)).isEqualTo("7");
        assertThat(Texts.EN.signed(-12.3, 0)).isEqualTo("−12");
        assertThat(Texts.EN.signed(0.6, 1)).isEqualTo("+0.6");
    }
}
