import { page } from '$app/state';
import { toLang, translator } from './index';

/**
 * The current page's language and translator, read from `page.data.lang` (set per request by the
 * layout load, so server rendering never shares language between users).
 */
export const i18n = {
  get lang() {
    return toLang(page.data.lang);
  },
  get t() {
    return translator(toLang(page.data.lang));
  }
};
