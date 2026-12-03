package com.ringlife.backend.plugin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.ringlife.backend.compute.DailyComputationService;
import com.ringlife.backend.device.TokenService;

/**
 * The device's language (ADR 0054): `Accept-Language` of an authenticated request is saved on the device, and a change
 * rewrites today's plugin results before the response. Real database, synthetic data.
 */
@SpringBootTest
@AutoConfigureMockMvc
class PluginLanguageApiTest {

    private static final Path DB_DIR = createTempDir();

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("RINGLIFE_DB_PATH", () -> DB_DIR.resolve("language.sqlite").toString());
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    TokenService tokens;

    @Autowired
    DailyComputationService computation;

    @Autowired
    PluginService plugins;

    private String device;
    private String token;

    @BeforeEach
    void freshDeviceWithAWeekOfSleep() {
        jdbc.update("DELETE FROM plugin_result");
        jdbc.update("DELETE FROM plugin_state");
        jdbc.update("DELETE FROM daily_score");
        jdbc.update("DELETE FROM api_token");
        jdbc.update("DELETE FROM device");
        device = java.util.UUID.randomUUID().toString();
        jdbc.update("INSERT INTO device (id, mac, model) VALUES (?, ?, 'synthetic')", device, "synthetic-" + device);
        token = tokens.issue(device);
        LocalDate today = computation.today();
        for (int i = 1; i <= 7; i++) {
            jdbc.update(
                    "INSERT INTO daily_score (device_id, day, kind, algo_version, value, components, computed_at) "
                            + "VALUES (?, ?, 'sleep', 'v1', 80, '[]', 0)",
                    device, today.minusDays(i).toString());
        }
        // Evaluated as after an upload, before the app says its language: Italian.
        plugins.evaluateAll(device);
    }

    private ResultActions list(String acceptLanguage) throws Exception {
        MockHttpServletRequestBuilder request =
                get("/api/v1/devices/" + device + "/plugins").header("Authorization", "Bearer " + token);
        if (acceptLanguage != null) {
            request = request.header("Accept-Language", acceptLanguage);
        }
        return mvc.perform(request);
    }

    private String storedLanguage() {
        return jdbc.queryForObject("SELECT language FROM device WHERE id = ?", String.class, device);
    }

    @Test
    void aNewDeviceIsItalianAndAnItalianRequestKeepsTheItalianResults() throws Exception {
        assertThat(storedLanguage()).isEqualTo("it");
        list("it").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].manifest.name").value("Report settimanale"))
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].result.cards[0].title").value("Sonno"));
        assertThat(storedLanguage()).isEqualTo("it");
    }

    @Test
    void englishIsSavedAndTheSameRequestAlreadyReadsTheResultsInEnglish() throws Exception {
        list("en").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].manifest.name").value("Weekly report"))
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].result.cards[0].title").value("Sleep"))
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].result.cards[0].caption")
                        .value("Average of the last 7 days. Still too few days in the week before for a comparison."))
                .andExpect(jsonPath("$[?(@.manifest.id=='caffeine-window')].manifest.config[0].label").value("Usual wake-up time"))
                .andExpect(jsonPath("$[?(@.manifest.id=='caffeine-window')].result.cards[0].title").value("Caffeine window"))
                .andExpect(jsonPath("$[?(@.manifest.id=='caffeine-window')].result.cards[0].rows[0].label").value("From"))
                // Home Assistant entities stay Italian.
                .andExpect(jsonPath("$[?(@.manifest.id=='migraine')].manifest.entities[0].name").value("Rischio emicrania"));
        assertThat(storedLanguage()).isEqualTo("en");
    }

    @Test
    void anotherLanguageOrNoHeaderKeepsTheSavedOneAndItalianComesBack() throws Exception {
        list("en-GB,en;q=0.9").andExpect(status().isOk());
        assertThat(storedLanguage()).isEqualTo("en");

        list("fr-FR").andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].manifest.name").value("Weekly report"));
        list(null).andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].result.cards[0].title").value("Sleep"));
        assertThat(storedLanguage()).isEqualTo("en");

        list("it-IT,it;q=0.9")
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].manifest.name").value("Report settimanale"))
                .andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].result.cards[0].title").value("Sonno"));
        assertThat(storedLanguage()).isEqualTo("it");
    }

    @Test
    void theNightJobWritesInTheSavedLanguage() throws Exception {
        list("en").andExpect(status().isOk());
        jdbc.update("DELETE FROM plugin_result");
        plugins.evaluateEveryDevice();
        list(null).andExpect(jsonPath("$[?(@.manifest.id=='weekly-report')].result.cards[0].title").value("Sleep"));
    }

    @Test
    void errorsComeInTheLanguageOfTheRequest() throws Exception {
        mvc.perform(get("/api/v1/devices/" + device + "/plugins?day=ieri")
                        .header("Authorization", "Bearer " + token)
                        .header("Accept-Language", "en"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Invalid day: use YYYY-MM-DD"));
        mvc.perform(get("/api/v1/devices/" + device + "/plugins?day=ieri").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Giorno non valido: usa AAAA-MM-GG"));
        mvc.perform(get("/api/v1/devices/" + device + "/plugins").header("Accept-Language", "en"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Invalid token"));
    }

    private static Path createTempDir() {
        try {
            return Files.createTempDirectory("ringlife-language-test");
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }
}
