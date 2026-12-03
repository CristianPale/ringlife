package com.ringlife.backend.plugin;

import java.time.LocalDate;

import com.ringlife.backend.i18n.Language;

/**
 * Un modulo tematico (docs/plugins.md, ADR 0013). E' una funzione pura di cio' che il contesto fornisce: non legge
 * il database, non scrive, non chiama servizi esterni. I plugin sono bean Spring registrati nel codice.
 */
public interface Plugin {

    String id();

    /** The manifest with its texts (name, description, parameter labels) in the given language (ADR 0054). */
    PluginManifest manifest(Language language);

    /** The manifest in Italian: identifiers, version, cadence and entities do not depend on the language. */
    default PluginManifest manifest() {
        return manifest(Language.IT);
    }

    /** Le card e gli insight per il giorno indicato. Non lancia per mancanza di dati: restituisce un risultato vuoto. Texts in the language of the context. */
    PluginResult evaluate(PluginContext context, LocalDate day);
}
