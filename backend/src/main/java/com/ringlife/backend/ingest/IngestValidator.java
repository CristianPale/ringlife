package com.ringlife.backend.ingest;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Component;

import com.ringlife.backend.common.ApiException;
import com.ringlife.backend.ingest.IngestDtos.Session;
import com.ringlife.backend.ingest.IngestDtos.Stage;

/**
 * Controlli sui dati in arrivo. Un solo elemento non valido rifiuta tutta la richiesta: il telefono non
 * riceve mai un successo parziale e puo' ripetere la richiesta intera. I messaggi non citano i valori ricevuti.
 */
@Component
class IngestValidator {

    static final int MAX_SAMPLES = 5000;
    static final int MAX_SESSIONS = 31;
    static final int MAX_STAGES = 500;
    static final Set<String> METRICS = Set.of("HR", "SPO2", "STRESS", "HRV", "TEMP", "STEPS", "CALORIES");
    static final Set<String> STAGES = Set.of("deep", "light", "rem", "awake");

    private static final long EARLIEST_TS = Instant.parse("2020-01-01T00:00:00Z").toEpochMilli();
    private static final Duration FUTURE_SLACK = Duration.ofDays(1);
    private static final Duration MAX_SESSION = Duration.ofHours(24);
    private static final int MAX_OFFSET_MIN = 14 * 60;

    private final Clock clock;

    IngestValidator(Clock clock) {
        this.clock = clock;
    }

    int offset(Integer tzOffsetMin) {
        if (tzOffsetMin == null) {
            throw ApiException.badRequest("error.required", "tzOffsetMin");
        }
        if (Math.abs(tzOffsetMin) > MAX_OFFSET_MIN) {
            throw ApiException.badRequest("error.tzOffsetRange");
        }
        return tzOffsetMin;
    }

    void timestamp(long ts, String what) {
        if (ts < EARLIEST_TS || ts > clock.millis() + FUTURE_SLACK.toMillis()) {
            throw ApiException.badRequest("error.timestampRange." + what);
        }
    }

    void samples(List<IngestDtos.Sample> samples) {
        if (samples == null) {
            throw ApiException.badRequest("error.required", "samples");
        }
        if (samples.size() > MAX_SAMPLES) {
            throw ApiException.badRequest("error.tooManySamples", MAX_SAMPLES);
        }
        for (IngestDtos.Sample sample : samples) {
            if (sample == null || sample.metric() == null || !METRICS.contains(sample.metric())) {
                throw ApiException.badRequest("error.unknownMetric");
            }
            if (!Double.isFinite(sample.value())) {
                throw ApiException.badRequest("error.invalidValue");
            }
            timestamp(sample.ts(), "sample");
        }
    }

    void sessions(List<Session> sessions) {
        if (sessions == null) {
            throw ApiException.badRequest("error.required", "sessions");
        }
        if (sessions.size() > MAX_SESSIONS) {
            throw ApiException.badRequest("error.tooManySessions", MAX_SESSIONS);
        }
        for (Session session : sessions) {
            if (session == null) {
                throw ApiException.badRequest("error.invalidSession");
            }
            timestamp(session.start(), "sessionStart");
            timestamp(session.end(), "sessionEnd");
            if (session.end() <= session.start()) {
                throw ApiException.badRequest("error.sessionEndBeforeStart");
            }
            if (session.end() - session.start() > MAX_SESSION.toMillis()) {
                throw ApiException.badRequest("error.sessionTooLong");
            }
            stages(session);
        }
    }

    private void stages(Session session) {
        List<Stage> stages = session.stages() == null ? List.of() : session.stages();
        if (stages.size() > MAX_STAGES) {
            throw ApiException.badRequest("error.tooManyStages", MAX_STAGES);
        }
        List<Stage> ordered = new ArrayList<>(stages);
        for (Stage stage : ordered) {
            if (stage == null || stage.stage() == null || !STAGES.contains(stage.stage())) {
                throw ApiException.badRequest("error.unknownStage");
            }
            if (stage.end() <= stage.start()) {
                throw ApiException.badRequest("error.stageEndBeforeStart");
            }
            if (stage.start() < session.start() || stage.end() > session.end()) {
                throw ApiException.badRequest("error.stageOutsideSession");
            }
        }
        ordered.sort((a, b) -> Long.compare(a.start(), b.start()));
        for (int i = 1; i < ordered.size(); i++) {
            if (ordered.get(i).start() < ordered.get(i - 1).end()) {
                throw ApiException.badRequest("error.overlappingStages");
            }
        }
    }
}
