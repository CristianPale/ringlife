package com.ringlife.backend.common;

import java.util.Arrays;

import org.springframework.http.HttpStatus;

import com.ringlife.backend.i18n.Texts;

/**
 * Errore di richiesta con il suo codice HTTP. Il messaggio non contiene mai dati sanitari.
 *
 * <p>The message is a text key (`error.*` in `i18n/messages_*.properties`) with its arguments: the handler writes it
 * in the language of the request (ADR 0054). {@link #getMessage()} is the Italian text, for logs and tests.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String key;
    private final Object[] args;

    public ApiException(HttpStatus status, String key, Object... args) {
        super(italian(key, args));
        this.status = status;
        this.key = key;
        this.args = args == null ? new Object[0] : args.clone();
    }

    public HttpStatus status() {
        return status;
    }

    public static ApiException badRequest(String key, Object... args) {
        return new ApiException(HttpStatus.BAD_REQUEST, key, args);
    }

    /** The message in the given language; the key itself if no language has it. */
    public String message(Texts texts) {
        String text = texts.getOrNull(key, args);
        return text != null ? text : key;
    }

    private static String italian(String key, Object[] args) {
        String text = Texts.IT.getOrNull(key, args);
        return text != null ? text : key;
    }

    @Override
    public String toString() {
        return "ApiException[" + status + ", " + key + ", " + Arrays.toString(args) + "]";
    }
}
