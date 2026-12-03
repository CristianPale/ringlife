-- Energia prevista (ADR 0052): nuovo tipo di voce del diario, `energy` (livello 1-5 nel payload). SQLite non modifica
-- un CHECK esistente, quindi si ricrea la tabella con la lista ampliata, si copiano le righe e si rifa' l'indice.
CREATE TABLE journal_entry_new (
    device_id  TEXT   NOT NULL,
    id         TEXT   NOT NULL,
    ts         BIGINT NOT NULL,
    kind       TEXT   NOT NULL,
    payload    TEXT   NOT NULL,
    updated_at BIGINT NOT NULL,
    PRIMARY KEY (device_id, id),
    CONSTRAINT fk_journal_device FOREIGN KEY (device_id) REFERENCES device (id),
    CONSTRAINT ck_journal_kind CHECK (kind IN ('caffeine', 'alcohol', 'note', 'energy'))
);

INSERT INTO journal_entry_new SELECT device_id, id, ts, kind, payload, updated_at FROM journal_entry;

DROP TABLE journal_entry;

ALTER TABLE journal_entry_new RENAME TO journal_entry;

CREATE INDEX ix_journal_device_ts ON journal_entry (device_id, ts);
