/**
 * Swizzled (ejected) Footer: brand block with the medical disclaimer plus
 * link columns. Replaces the classic theme footer entirely.
 */
import React, {type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

type FooterLink = {label: string; to?: string; href?: string};

const COLUMNS: {title: string; links: FooterLink[]}[] = [
  {
    title: 'Learn',
    links: [
      {label: 'The basics', to: '/#basics'},
      {label: 'The data', to: '/#evolution'},
      {label: 'The story', to: '/#story'},
      {label: 'Blog', to: '/blog'},
    ],
  },
  {
    title: 'Guides',
    links: [
      {label: '15-Minute Foundation (free)', to: '/guides/15-minute-foundation'},
      {label: 'All guides', to: '/guides'},
      {label: 'Join the waitlist', to: '/#join'},
    ],
  },
  {
    title: 'Privacy',
    links: [
      {label: 'Privacy policy', to: '/privacy'},
      {label: 'Terms', to: '/terms'},
      {label: 'Cookie settings', href: '#cookie-settings'},
    ],
  },
];

function FooterLinkItem({link}: {link: FooterLink}): ReactNode {
  return link.to ? (
    <Link className={styles.link} to={link.to}>
      {link.label}
    </Link>
  ) : (
    <a className={styles.link} href={link.href}>
      {link.label}
    </a>
  );
}

function Footer(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const fields = siteConfig.customFields ?? {};
  const follow: FooterLink[] = [
    {label: 'YouTube', href: fields.youtubeUrl as string},
    {label: 'Instagram', href: fields.instagramUrl as string},
    {label: 'Strava', href: fields.stravaUrl as string},
    {label: 'RSS', href: '/blog/rss.xml'},
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <Link to="/" className={styles.wordmark}>
              <img src={useBaseUrl('/img/logo.svg')} alt="" width={22} height={28} className={styles.crest} />
              Forced to Slow Down
            </Link>
            <p className={styles.disclaimer}>
              Not medical advice. I’m a runner sharing what worked for me. If you’re in pain or injured, see a qualified
              professional before trying any drill.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} className={styles.col} aria-label={col.title}>
              <span className={styles.colTitle}>{col.title}</span>
              {col.links.map((l) => (
                <FooterLinkItem key={l.label} link={l} />
              ))}
            </nav>
          ))}
          <nav className={styles.col} aria-label="Follow">
            <span className={styles.colTitle}>Follow</span>
            {follow.map((l) => (
              <FooterLinkItem key={l.label} link={l} />
            ))}
          </nav>
        </div>
        <div className={styles.bottom}>
          <span>© {new Date().getFullYear()} Forced to Slow Down · forcedtoslowdown.com</span>
          <span>Running data from Strava · little by little, and safely</span>
        </div>
      </div>
    </footer>
  );
}

export default React.memo(Footer);
