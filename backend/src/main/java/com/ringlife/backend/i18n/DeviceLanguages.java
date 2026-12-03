package com.ringlife.backend.i18n;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * The language saved on each device (`device.language`, ADR 0054). It is stored because the night job, the alerts and
 * the pushes write texts with no request in progress. Italian for an unknown device.
 */
@Repository
public class DeviceLanguages {

    private final JdbcTemplate jdbc;

    public DeviceLanguages(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Language of(String deviceId) {
        List<String> rows = jdbc.queryForList("SELECT language FROM device WHERE id = ?", String.class, deviceId);
        return rows.isEmpty() ? Language.IT : Language.ofCode(rows.get(0));
    }

    public Texts textsOf(String deviceId) {
        return Texts.of(of(deviceId));
    }

    /** Saves the language; true only when it changed. */
    public boolean set(String deviceId, Language language) {
        return jdbc.update("UPDATE device SET language = ? WHERE id = ? AND language <> ?", language.code(), deviceId, language.code()) > 0;
    }
}
