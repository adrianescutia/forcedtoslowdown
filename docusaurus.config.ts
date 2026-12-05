import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {marketingHeadTags} from './marketing.config';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Anton&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap';

const config: Config = {
  title: 'Forced to Slow Down',
  tagline: 'Body mechanics for runners finding their way back.',
  favicon: 'img/favicon.svg',

  future: {
    v4: true,
  },

  url: 'https://forcedtoslowdown.com',
  baseUrl: '/',

  organizationName: 'adrianescutia',
  projectName: 'forcedtoslowdown',

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // Site-wide values used by the homepage and swizzled components.
  customFields: {
    // Members API (Cloudflare Worker). Local API: FTSD_API_BASE=http://localhost:8787 bun start
    // While empty, member-only parts (videos, tracker saving) show as locked.
    apiBase: process.env.FTSD_API_BASE ?? 'https://api.forcedtoslowdown.com',
    // Form endpoint of your newsletter provider (ConvertKit/Kit, Buttondown,
    // MailerLite...). While empty, sign-up forms use HubSpot collected forms.
    newsletterAction: '',
    stravaUrl: 'https://www.strava.com/athletes/15872508',
    youtubeUrl: 'https://www.youtube.com/@forcedtoslowdown',
    instagramUrl: 'https://www.instagram.com/forcedtoslowdown',
  },

  headTags: [
    ...marketingHeadTags(process.env.NODE_ENV !== 'production'),
    {tagName: 'link', attributes: {rel: 'icon', type: 'image/png', sizes: '32x32', href: '/img/favicon-32.png'}},
    {tagName: 'link', attributes: {rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png'}},
    {tagName: 'link', attributes: {rel: 'manifest', href: '/site.webmanifest'}},
    {tagName: 'meta', attributes: {name: 'theme-color', content: '#12100D'}},
    {tagName: 'link', attributes: {rel: 'preconnect', href: 'https://fonts.googleapis.com'}},
    {tagName: 'link', attributes: {rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous'}},
  ],
  clientModules: ['./src/marketing/clientModule.ts', './src/lib/attributionClient.ts'],
  stylesheets: [{href: FONTS_URL, type: 'text/css'}],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: 'guides',
          sidebarPath: './sidebars.ts',
        },
        blog: {
          blogTitle: 'Blog',
          blogDescription:
            'The story, the data and the drills behind a runner’s comeback from hip and hamstring pain.',
          blogSidebarTitle: 'Recent posts',
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
            title: 'Forced to Slow Down',
            description: 'Body mechanics for runners finding their way back.',
          },
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    // Share image for social posts and link previews (1200×630).
    image: 'img/social-card.png',
    metadata: [
      {
        name: 'keywords',
        content:
          'return to running, running injury, hip pain runners, hamstring pain, mobility, balance, body mechanics, masters runner',
      },
    ],
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Forced to Slow Down',
      style: 'dark',
      logo: {
        alt: 'Forced to Slow Down ember crest',
        src: 'img/logo.svg',
        width: 22,
        height: 28,
      },
      items: [
        {to: '/#why', label: 'Why', position: 'left'},
        {to: '/#evolution', label: 'The data', position: 'left'},
        {to: '/#basics', label: 'The basics', position: 'left'},
        {
          type: 'docSidebar',
          sidebarId: 'guidesSidebar',
          position: 'left',
          label: 'Guides',
        },
        {to: '/mcgill-big-three', label: 'McGill Big 3', position: 'left'},
        {to: '/pricing', label: 'Pricing', position: 'left'},
        {to: '/blog', label: 'Blog', position: 'left'},
        {to: '/account', label: 'Account', position: 'right'},
        {
          to: '/#join',
          label: 'Get the free routine',
          position: 'right',
          className: 'navbar-cta',
        },
      ],
    },
    // Rendered by the swizzled component in src/theme/Footer.
    footer: {
      style: 'dark',
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
