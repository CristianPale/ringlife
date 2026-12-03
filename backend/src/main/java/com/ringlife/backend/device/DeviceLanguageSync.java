package com.ringlife.backend.device;

import org.springframework.stereotype.Service;

import com.ringlife.backend.i18n.DeviceLanguages;
import com.ringlife.backend.i18n.Language;
import com.ringlife.backend.plugin.PluginService;

/**
 * Keeps the device's language in step with the app (ADR 0054). Every authenticated request carries `Accept-Language`:
 * `it` or `en` (primary tag) is saved on the device, anything else or no header keeps the saved one. When it changes,
 * today's plugin results, the ones `GET .../plugins` serves, are recomputed before the response, so the same request
 * already reads them in the new language. Alert events already created keep the language they were written in.
 */
@Service
class DeviceLanguageSync {

    private final DeviceLanguages languages;
    private final PluginService plugins;

    DeviceLanguageSync(DeviceLanguages languages, PluginService plugins) {
        this.languages = languages;
        this.plugins = plugins;
    }

    /** Applies the header of a request of the device; true when the language changed. */
    boolean apply(String deviceId, String acceptLanguage) {
        Language requested = Language.fromAcceptLanguage(acceptLanguage).orElse(null);
        if (requested == null || !languages.set(deviceId, requested)) {
            return false;
        }
        plugins.evaluateAll(deviceId);
        return true;
    }
}
