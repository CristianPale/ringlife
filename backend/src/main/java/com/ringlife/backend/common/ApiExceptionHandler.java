package com.ringlife.backend.common;

import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.i18n.Texts;

import jakarta.servlet.http.HttpServletRequest;

/** Errors in the language of the request (`Accept-Language`, ADR 0054); Italian without one. */
@RestControllerAdvice
class ApiExceptionHandler {

    @ExceptionHandler(ApiException.class)
    ResponseEntity<Map<String, String>> handle(ApiException e, HttpServletRequest request) {
        return ResponseEntity.status(e.status()).body(Map.of("error", e.message(texts(request))));
    }

    /** JSON malformato o con tipi sbagliati: stesso 400 pulito, senza riportare il contenuto ricevuto. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException e, HttpServletRequest request) {
        return ResponseEntity.badRequest().body(Map.of("error", texts(request).get("error.body")));
    }

    private static Texts texts(HttpServletRequest request) {
        return Texts.of(Language.fromAcceptLanguage(request.getHeader(HttpHeaders.ACCEPT_LANGUAGE)).orElse(Language.IT));
    }
}
