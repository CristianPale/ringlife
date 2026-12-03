import { MessageKey, t } from '../i18n/i18n';
import { ChipOption } from '../shared/chip-group.component';

/**
 * A choice whose label follows the language (docs/adr/0054): the getter reads `t()` at each access, so a list kept in
 * a module constant or a component field still re-renders when the language changes.
 */
export function liveOption(code: string, key: MessageKey): ChipOption {
  return {
    code,
    get label(): string {
      return t(key);
    },
  };
}
