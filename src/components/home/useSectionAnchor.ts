import useBrokenLinks from '@docusaurus/useBrokenLinks';

/**
 * Registers a section id with Docusaurus' broken-anchor checker, so links like
 * `/#why` in the navbar and footer are validated at build time.
 */
export default function useSectionAnchor(id: string): string {
  useBrokenLinks().collectAnchor(id);
  return id;
}
