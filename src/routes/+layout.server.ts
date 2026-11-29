import type { LayoutServerLoad } from './$types';

/** Language for this request (cookie or `?lang=`), read per request so SSR never mixes users. */
export const load: LayoutServerLoad = ({ locals, url }) => {
  // Reading the param makes SvelteKit re-run this load when the language link is followed.
  url.searchParams.get('lang');
  return { lang: locals.lang };
};
