<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';

  let { text, t }: { text: string; t: Translate } = $props();
  let done = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      done = true;
      setTimeout(() => (done = false), 2500);
    } catch {
      done = false;
    }
  }
</script>

<button type="button" class="button" onclick={copy}>{t('common.copy')}</button>
<span class="small" role="status">{done ? t('common.copied') : ''}</span>
