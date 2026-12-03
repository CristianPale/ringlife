# What's new in RingLife

One version for the iPhone app and the home server (the Home Assistant app): every release brings both to the same version. Home Assistant shows these notes when an update is available, and GitHub shows them on the release.

## Unreleased

### New

### Fixes

## 1.3.1 — 3 December 2026

### Fixes

- Project page: release notes, changelog and README of the public repository are in English and describe predicted energy and the English interface.

## 1.3.0 — 3 December 2026

### New

- Predicted energy: on Today, the 24-hour ring shows how your energy changes during the day, from waking up to bedtime, with the dip and the peak. A line under the ring gives your energy now and the next dip or peak. It is an estimate from your last nights of sleep, your rhythm, your Recovery and your caffeine, not a measurement.
- Today: slide your finger along the ring to read the time and what is at that point (predicted energy, sleep, caffeine window). A tap in the centre still opens Recovery.
- Log › Energy: say how you feel from 1 to 5, and the plugin page compares your answers with the prediction.
- Settings › Language, at the bottom of the list: System, Italiano or English. System follows the phone language. In English you get every screen of the app and the server texts (plugins, alerts, notifications, report for your doctor); dates and numbers follow the chosen language. The ring notifications (battery, "Ring not read"), the answers of the Shortcuts action and the Guide are in English too; permission texts and the action name follow the phone language. Home Assistant entities stay in Italian.

### Fixes

- Temperature: the ring does not record it by itself, so RingLife now asks it for a measurement after each read with the app open, at most every 30 minutes, and at night with a background task, about every hour and a half from an hour after your usual bedtime until you wake up, when iOS allows it. The values go to the server and feed the night temperature and the fatigue signals.
- Today: sliding your finger along the ring no longer starts a page refresh.

## 1.2.1 — 29 November 2026

### Fixes

- Project page: the public README shows screenshots of the app.

## 1.2.0 — 29 November 2026

### New

- iPhone: every release also has an unsigned IPA to sideload (AltStore, SideStore, Sideloadly) with a free Apple ID, without push notifications. The tested way remains TestFlight.

### Fixes

- Recovery: once the score is computed it no longer says "still calibrating". It gives the number and how many days are left before the comparison with your usual Recovery (7 Recovery scores are needed first); the fatigue signals say which signal is still waiting for your average.

## 1.1.0 — 26 November 2026

### New

- Android app: a signed APK in every release. It is available but untested (the tested platform remains iOS) and reads the ring only while the app is open.

### Fixes

- The release publishes the code to the public repository again: the secret check took the made-up values of the tests for secrets.

## 1.0.0 — 26 November 2026

### New

- Home server: new `apns_topic` option to receive push notifications with an app built with a Bundle ID other than the default one.

### Fixes

- At every read the app checks that the ring still has the chosen measurements turned on (heart rate, stress, oxygen, HRV, temperature) and turns them back on if it lost them. Settings › Ring says when this happened.
- Background reads: if time runs out on the last request, the measurements already read are kept and sent, instead of losing the whole read.
- A Shortcuts automation is no longer interrupted by the app starting in the background to run it.

## 0.2.1 — 25 November 2026

### Fixes

- 0.2.0 did not reach Home Assistant: the release had stopped on an internal check. 0.2.1 contains the same changes.

## 0.2.0 — 25 November 2026

### New

- Alerts: the home server alerts you when fatigue, night temperature, resting heart rate, HRV, night breathing, Recovery or migraine risk are far from your usual. List from the bell on Today, notifications with quiet hours and a short lock-screen text, chosen in Settings › Notifications and at first launch.
- A notification if nobody reads the ring for 24 hours, even with the app closed.
- Today is shorter: ring, sentence of the day, scores and one line for each daily plugin with its summary (for example "Low risk"). The full cards are on the plugin page.
- New Body tab: today's heart rate, temperature, Measure now, workout and breathing, with the workout minutes of the last 8 weeks.
- Trends: new "Your weeks" section with Weekly report, Social jetlag and Circadian rhythm.
- Heart rate monitoring becomes Workout: activity type, target zone, pause, heart rate recovery after one minute and calories estimated from heart rate.
- Server: every plugin says whether it is daily or weekly and sends a one-line summary of its result.
- New Guide: one page for each score, measurement and plugin, with how it is computed and how to read it. It opens from the "i" button next to titles or from Settings › Guide.
- Guide: new page on social jetlag, with what it is, how RingLife computes it, an example and the limits.
- Today: new "Today's heart rate" section with the last measurement of the ring, the chart of the day (read it with a tap) and your night resting heart rate as a reference.
- Settings › Habits: the caffeine you take every day at the same time. The Diary logs it by itself; on a day you skip it, "Remove" in the Diary.
- Today says how many nights are left before calibration ends, and Recovery explains why it is not there yet.
- One version and one changelog for app and server, in the notes of Home Assistant, TestFlight and GitHub.
- Temperature: "Measure now" makes the ring measure now, in about 30 seconds, instead of "Read now", which showed only the last automatic measurement.
- New "Measure now" page, from Today: heart rate, blood oxygen, HRV, stress and temperature measured now by the ring.
- Background reads: after each read the app tries to send the data to the server and to check alerts, without opening it. With background reading on, iOS also reads once after your usual wake-up time.
- Your own alerts: in Settings › Notifications build up to 20 alerts from a measurement, above or below your average or a value, for how many days in a row (for example "Steps below 3,000 for 3 days in a row").
- Notifications from the home server: with Apple's key on the server, every alert arrives as soon as the server computes it, even with the app closed. The text travels encrypted: Apple only sees "RingLife alert". Turn them on in Settings › Notifications after the one-time setup ([docs/ios-build.md](docs/ios-build.md#push-notifications)).
- Settings › Ring and the Guide explain which Shortcuts automations to create to read the ring on a schedule, with a button that opens Shortcuts. The log of background reads says whether the data reached the server.

### Fixes

- Without a server for several days, with background reads, the phone no longer drops the oldest ring reads: the queue keeps months of data and sends them as soon as the server is back.
- Away from home, with the home server unreachable, the app no longer shows everything empty: it keeps the last downloaded data, says when it is from and adds today's steps and the night just read from the ring. Back home, it sends and catches up by itself.
- "Skip" at launch really cancels the read: it no longer looks for the ring, no longer tries the server and no longer shows the error dialog.
- Plugin cards: rows with a long value (for example in Social jetlag) no longer squeeze the labels of the other rows.
- Sleep: a night read before waking up (in the background or when returning to the app) now arrives whole with the morning read, instead of stopping at the time of the read. The first read after the update repairs the nights the ring still keeps.
- Server update: the script makes the Supervisor reload the apps with `ha store reload`, and when run again after an error it retries instead of saying "Already up to date".

## 0.1.0

Test versions up to 23 November 2026, without a list of changes.
