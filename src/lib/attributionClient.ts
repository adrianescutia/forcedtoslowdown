// Captures UTM tags on every route, including the first page load (see src/lib/attribution.ts).
import {captureUtm} from './attribution';

export function onRouteDidUpdate({location}: {location: Location}) {
  captureUtm(location.search);
}
