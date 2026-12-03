package com.ringlife.backend.plugin;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import com.ringlife.backend.i18n.Texts;

/**
 * Il PDF del report per il medico (ADR 0019): solo testo e una tabella, con i font standard. Nessun nome, nessuna data di
 * nascita, nessuna nota libera: i dati sono quelli di {@link MigraineReport.Data}.
 *
 * <p>Written in the language of the request that asks for it (ADR 0054); dates as dd/MM/yyyy in both languages.
 */
final class MigrainePdf {

    static final String DISCLAIMER = Texts.IT.get("pdf.disclaimer");
    static final String FOOTER = Texts.IT.get("pdf.footer");
    static final String RECURRENCE_CAUTION = Texts.IT.get("pdf.recurrence.caution");

    private static final float MARGIN = 40;
    private static final float WIDTH = PDRectangle.A4.getWidth() - 2 * MARGIN;
    private static final float LEADING = 1.35f;
    /** Colonne della tabella degli episodi: inizio, durata, picco, sintomi, lato, farmaci, cause. Somma = larghezza utile. */
    private static final float[] COLUMNS = {72, 52, 34, 108, 66, 84, 99};
    private static final String[] HEAD = {"start", "duration", "peak", "symptoms", "side", "medication", "causes"};

    private final PDFont regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
    private final PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

    private PDDocument document;
    private PDPageContentStream stream;
    private float y;
    private int pages;
    private Texts t = Texts.IT;
    private DateTimeFormatter day;
    private DateTimeFormatter start;

    /** In Italian. */
    byte[] render(MigraineReport.Data data, Instant generatedAt, ZoneId zone) {
        return render(data, generatedAt, zone, Texts.IT);
    }

    byte[] render(MigraineReport.Data data, Instant generatedAt, ZoneId zone, Texts texts) {
        t = texts;
        day = DateTimeFormatter.ofPattern("dd/MM/yyyy", t.locale());
        start = DateTimeFormatter.ofPattern("dd/MM HH:mm", t.locale());
        try (PDDocument doc = new PDDocument()) {
            document = doc;
            doc.getDocumentInformation().setTitle(t.get("pdf.title"));
            doc.getDocumentInformation().setCreator("RingLife");
            newPage();

            text(t.get("pdf.title"), bold, 20);
            gap(4);
            text(t.get("pdf.period", day.format(data.from()), day.format(data.to()), data.days()), regular, 10);
            text(t.get("pdf.generated", day.format(generatedAt.atZone(zone))), regular, 10);
            gap(4);
            text(t.get("pdf.disclaimer"), regular, 9);
            gap(14);

            text(t.get("pdf.summary"), bold, 13);
            gap(2);
            summary(data);
            gap(14);

            if (data.summary() != null) {
                text(t.get("pdf.episodes"), bold, 13);
                gap(4);
                table(data, zone);
                gap(14);
                text(t.get("migraine.report.recurrences"), bold, 13);
                gap(2);
                recurrences(data);
            }
            stream.close();
            stream = null;
            footers();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            doc.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Creazione del PDF non riuscita", e);
        }
    }

    private void summary(MigraineReport.Data data) throws IOException {
        MigraineReport.Summary s = data.summary();
        if (s == null) {
            text(t.get("pdf.none"), regular, 10);
            return;
        }
        text(t.get(s.headacheDays() == 1 ? "pdf.episodes.one" : "pdf.episodes.other", s.episodes(), s.headacheDays()), regular, 10);
        text(t.get("pdf.intensity", s.peakMax(), t.fixed(s.peakAverage(), 1)), regular, 10);
        text(
                s.averageDurationMin() == null
                        ? t.get("pdf.duration.none")
                        : t.get("pdf.duration", duration(s.averageDurationMin())),
                regular,
                10);
        text(t.get("pdf.medication",
                t.get(s.medicationIntakes() == 1 ? "pdf.intakes.one" : "pdf.intakes.other", s.medicationIntakes()),
                t.get(s.medicationDays() == 1 ? "pdf.days.one" : "pdf.days.other", s.medicationDays())), regular, 10);
    }

    private void table(MigraineReport.Data data, ZoneId zone) throws IOException {
        String[] head = new String[HEAD.length];
        for (int i = 0; i < HEAD.length; i++) {
            head[i] = t.get("pdf.column." + HEAD[i]);
        }
        row(head, bold, true);
        List<MigraineReport.EpisodeRow> episodes = new ArrayList<>(data.episodes());
        episodes.sort(Comparator.comparingLong(MigraineReport.EpisodeRow::start).reversed());
        for (MigraineReport.EpisodeRow e : episodes) {
            String durationText = e.end() == null ? t.get("pdf.ongoing") : duration((e.end() - e.start()) / 60_000);
            String medication = e.medicationCount() == 0
                    ? t.get("pdf.noMedication")
                    : e.medicationCount() + (e.medicationHelp() == null ? "" : " (" + MigraineReport.help(e.medicationHelp(), t) + ")");
            row(
                    new String[] {
                        start.format(Instant.ofEpochMilli(e.start()).atZone(zone)),
                        durationText,
                        e.peak() + "/10",
                        join(e.symptoms().stream().map(code -> MigraineReport.symptom(code, t)).toList()),
                        e.location() == null ? "-" : MigraineReport.location(e.location(), t),
                        medication,
                        join(e.causes().stream().map(code -> MigraineReport.cause(code, t)).toList())
                    },
                    regular,
                    false);
        }
    }

    private void recurrences(MigraineReport.Data data) throws IOException {
        if (data.summary().episodes() < 5) {
            text(t.get("migraine.report.fewEpisodes", 5), regular, 10);
            return;
        }
        if (data.recurrences().isEmpty()) {
            text(t.get("pdf.recurrence.none"), regular, 10);
        } else {
            for (MigraineReport.Recurrence r : data.recurrences()) {
                text(t.get("pdf.recurrence", r.label(), r.describe(t)), regular, 10);
            }
        }
        gap(4);
        text(t.get("pdf.recurrence.caution"), regular, 9);
    }

    private static String join(List<String> items) {
        return items.isEmpty() ? "-" : String.join(", ", items);
    }

    private static String duration(long minutes) {
        return (minutes / 60) + " h " + String.format(Locale.ROOT, "%02d", minutes % 60) + " min";
    }

    // --- impaginazione ---------------------------------------------------------------------------------------------

    private void newPage() throws IOException {
        if (stream != null) {
            stream.close();
        }
        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);
        stream = new PDPageContentStream(document, page);
        pages++;
        y = PDRectangle.A4.getHeight() - MARGIN;
    }

    private void ensure(float height) throws IOException {
        if (y - height < MARGIN + 30) {
            newPage();
        }
    }

    private void gap(float points) {
        y -= points;
    }

    private void text(String content, PDFont font, float size) throws IOException {
        for (String line : wrap(content, font, size, WIDTH)) {
            ensure(size * LEADING);
            stream.beginText();
            stream.setFont(font, size);
            stream.newLineAtOffset(MARGIN, y - size);
            stream.showText(line);
            stream.endText();
            y -= size * LEADING;
        }
    }

    /** Una riga di tabella: ogni cella va a capo nella sua colonna, la riga è alta quanto la cella più alta. */
    private void row(String[] cells, PDFont font, boolean header) throws IOException {
        float size = 8.5f;
        List<List<String>> wrapped = new ArrayList<>();
        int lines = 1;
        for (int i = 0; i < cells.length; i++) {
            List<String> w = wrap(cells[i], font, size, COLUMNS[i] - 6);
            wrapped.add(w);
            lines = Math.max(lines, w.size());
        }
        float height = lines * size * LEADING + 6;
        ensure(height);
        if (header) {
            stream.setNonStrokingColor(0.92f);
            stream.addRect(MARGIN, y - height, WIDTH, height);
            stream.fill();
            stream.setNonStrokingColor(0f);
        }
        float x = MARGIN;
        for (int i = 0; i < cells.length; i++) {
            float lineY = y - 3 - size;
            for (String line : wrapped.get(i)) {
                stream.beginText();
                stream.setFont(font, size);
                stream.newLineAtOffset(x + 3, lineY);
                stream.showText(line);
                stream.endText();
                lineY -= size * LEADING;
            }
            x += COLUMNS[i];
        }
        stream.setStrokingColor(0.8f);
        stream.moveTo(MARGIN, y - height);
        stream.lineTo(MARGIN + WIDTH, y - height);
        stream.stroke();
        stream.setStrokingColor(0f);
        y -= height;
    }

    private void footers() throws IOException {
        int total = document.getNumberOfPages();
        for (int i = 0; i < total; i++) {
            try (PDPageContentStream s = new PDPageContentStream(document, document.getPage(i), PDPageContentStream.AppendMode.APPEND, true)) {
                float footerY = MARGIN - 6 + 24;
                for (String line : wrap(t.get("pdf.footer"), regular, 7.5f, WIDTH - 60)) {
                    s.beginText();
                    s.setFont(regular, 7.5f);
                    s.newLineAtOffset(MARGIN, footerY);
                    s.showText(line);
                    s.endText();
                    footerY -= 9;
                }
                String page = t.get("pdf.page", i + 1, total);
                s.beginText();
                s.setFont(regular, 7.5f);
                s.newLineAtOffset(MARGIN + WIDTH - regular.getStringWidth(page) / 1000 * 7.5f, MARGIN - 6 + 24);
                s.showText(page);
                s.endText();
            }
        }
    }

    // --- testo -----------------------------------------------------------------------------------------------------

    private List<String> wrap(String content, PDFont font, float size, float width) throws IOException {
        List<String> lines = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String word : safe(content, font).split(" ")) {
            String candidate = current.isEmpty() ? word : current + " " + word;
            if (!current.isEmpty() && font.getStringWidth(candidate) / 1000 * size > width) {
                lines.add(current.toString());
                current = new StringBuilder(word);
            } else {
                current = new StringBuilder(candidate);
            }
        }
        lines.add(current.toString());
        return lines;
    }

    /** I font standard non hanno tutti i caratteri: quelli che non si codificano diventano «?» invece di far fallire il PDF. */
    private static String safe(String content, PDFont font) {
        StringBuilder out = new StringBuilder();
        content.codePoints().forEach(cp -> {
            String c = new String(Character.toChars(cp));
            try {
                font.encode(c);
                out.append(c);
            } catch (IOException | IllegalArgumentException e) {
                out.append('?');
            }
        });
        return out.toString();
    }
}
