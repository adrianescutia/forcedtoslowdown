import type {FormEvent} from 'react';

export function submitHubspotForm(event: FormEvent<HTMLFormElement>): string {
  event.preventDefault();
  if (!window.__hubspotLoaded) {
    return 'The signup service could not be loaded. Disable content blockers or try again later.';
  }
  return 'Thanks! Your signup request is being processed.';
}
