// Tests run with an Italian phone, like the main user: `system` in Settings resolves to Italian (docs/adr/0054).
Object.defineProperty(navigator, 'language', { value: 'it-IT', configurable: true });
Object.defineProperty(navigator, 'languages', { value: ['it-IT'], configurable: true });
