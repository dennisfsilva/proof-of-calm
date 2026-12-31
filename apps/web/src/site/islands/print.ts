import { PRINT_BUTTON } from '../../../lib/site/print-button';

// The island of What to keep (docs/UX.md §12): its button opens the browser's own way to print the page. The page holds
// the button unseen until this listener stands on it, so nobody finds one that does nothing.
const button = document.querySelector<HTMLButtonElement>(`[${PRINT_BUTTON}]`);
button?.addEventListener('click', () => window.print());
button?.toggleAttribute('data-ready', true);
