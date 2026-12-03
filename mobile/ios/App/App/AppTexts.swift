import Foundation

/// The texts the native code writes itself: notifications and the Shortcuts dialogs (docs/adr/0054). They follow the
/// language chosen in the app, which `configure` stores; before the first `configure` they follow the phone like the
/// app's «Sistema»: Italian if the first Italian or English entry of the phone is Italian, English otherwise.
/// Permission texts and the Shortcuts action name come from the `.lproj` tables instead: iOS reads them itself, in the
/// phone's language.
enum AppTexts {
    static let languageKey = "app.language"

    static var isEnglish: Bool {
        if let stored = UserDefaults.standard.string(forKey: languageKey), stored == "it" || stored == "en" {
            return stored == "en"
        }
        for code in Locale.preferredLanguages {
            if code.hasPrefix("it") { return false }
            if code.hasPrefix("en") { return true }
        }
        return true
    }

    private static func pick(_ it: String, _ en: String) -> String {
        isEnglish ? en : it
    }

    // MARK: Notifications

    static func ringNotReadTitle(hours: Int) -> String {
        pick("Anello non letto da \(hours) ore", "Ring not read for \(hours) hours")
    }

    static var ringNotReadBody: String {
        pick("Apri RingLife con l'anello vicino al telefono, o controlla che sia carico.",
             "Open RingLife with the ring near the phone, or check that it is charged.")
    }

    static var batteryLowTitle: String {
        pick("Anello quasi scarico", "Ring battery low")
    }

    static func batteryLowBody(percent: Int) -> String {
        pick("La batteria dell'anello è al \(percent)%. Mettilo in carica quando puoi.",
             "The ring battery is at \(percent)%. Charge it when you can.")
    }

    // MARK: Shortcuts

    static var shortcutAppActive: String {
        pick("RingLife è aperta: legge l'anello da sé.", "RingLife is open: it reads the ring by itself.")
    }

    static var shortcutUnlinked: String {
        pick("L'anello è scollegato da RingLife: ricollegalo da Impostazioni nell'app.",
             "The ring is disconnected from RingLife: reconnect it from Settings in the app.")
    }

    static func shortcutRead(partial: Bool, uploaded: Bool) -> String {
        let read = partial
            ? pick("Anello letto in parte (tempo scaduto)", "Ring read in part (time ran out)")
            : pick("Anello letto", "Ring read")
        return uploaded ? read + pick(" e dati inviati al server di casa.", " and data sent to the home server.") : read + "."
    }

    static func shortcutNotRead(outcome: String) -> String {
        let reason = shortcutReason(outcome)
        return pick("Anello non letto (\(reason)). Il motivo resta in Impostazioni › Anello.",
                    "Ring not read (\(reason)). The reason stays in Settings › Ring.")
    }

    /// The reason in a few words; the app shows the detail (the step where it stopped).
    static func shortcutReason(_ outcome: String) -> String {
        switch outcome {
        case "time_limit": return pick("tempo scaduto", "time ran out")
        case "ring_not_found": return pick("il telefono non trova l'anello", "the phone cannot find the ring")
        case "connect_failed": return pick("collegamento non riuscito", "connection failed")
        case "bluetooth_off": return pick("Bluetooth spento", "Bluetooth is off")
        case "bluetooth_unauthorized": return pick("manca il permesso Bluetooth", "Bluetooth permission missing")
        case "busy": return pick("un'altra lettura in corso", "another read in progress")
        case "expired", "app_reading": return pick("interrotta", "interrupted")
        default: return pick("errore", "error")
        }
    }
}
