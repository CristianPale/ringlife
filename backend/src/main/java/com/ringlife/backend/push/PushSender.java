package com.ringlife.backend.push;

import java.util.List;

import com.ringlife.backend.i18n.Texts;

/** Sends one push to a registered phone (ADR 0047). Never throws: every failure is an {@link Outcome}. */
public interface PushSender {

    /**
     * What the push says, encrypted: title, body, the app page to open and the events it covers. `timeSensitive` asks
     * iOS for the «time-sensitive» interruption level (delivery `importante`). `fallback` is the visible text shown if
     * the phone cannot decrypt, in the device's language (ADR 0054).
     */
    record Message(String title, String body, String route, List<String> ids, boolean timeSensitive, String fallback) {

        /** With the Italian fallback text. */
        public Message(String title, String body, String route, List<String> ids, boolean timeSensitive) {
            this(title, body, route, ids, timeSensitive, Texts.IT.get("push.fallback"));
        }

        public Message {
            fallback = fallback == null || fallback.isBlank() ? Texts.IT.get("push.fallback") : fallback;
        }
    }

    /** How Apple answered. */
    enum Result {
        /** 200: delivered to Apple. */
        SENT,
        /** 410, or 400 with a reason saying the token is no longer valid: the registration must go. */
        INVALID_TOKEN,
        /** Another 4xx: Apple refused this push, retrying does not help. */
        REJECTED,
        /** 5xx, 429 or a network error: retry on the next round. */
        RETRY
    }

    /** `status` is the HTTP status (0 without an answer), `reason` Apple's reason or a short description. */
    record Outcome(Result result, int status, String reason) {}

    Outcome send(PushRegistration registration, Message message);
}
