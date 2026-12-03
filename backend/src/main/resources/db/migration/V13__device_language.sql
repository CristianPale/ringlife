-- Lingua del dispositivo (ADR 0054): `it` o `en`, dall'intestazione Accept-Language dell'app. Serve salvata perche' job
-- notturno, avvisi e push scrivono testi senza una richiesta in corso. I dispositivi gia' registrati restano in italiano.
ALTER TABLE device ADD COLUMN language TEXT NOT NULL DEFAULT 'it';
