// @ts-check
import { themes as prismThemes } from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: '嵌入式技术知识库',
  tagline: '嵌入式系统技术资料与知识点',
  favicon: 'img/favicon.svg',
  url: process.env.SITE_IP ? `http://${process.env.SITE_IP}:3000` : 'http://127.0.0.1:3000',
  baseUrl: '/',
  markdown: { format: 'md' },
  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',
  i18n: { defaultLocale: 'zh-Hans', locales: ['zh-Hans'] },
  presets: [
    ['classic', {
      docs: {
        path: './docs',
        sidebarPath: './sidebars.js',
        routeBasePath: 'docs',
      },
      blog: false,
      theme: { customCss: './src/css/custom.css' },
    }],
  ],
  themeConfig: {
    colorMode: { defaultMode: 'light', disableSwitch: false, respectPrefersColorScheme: false },
    navbar: {
      title: '嵌入式技术知识库',
      logo: { alt: '嵌入式技术知识库', src: 'img/favicon.svg' },
      items: [
        { to: '/docs/知识索引', label: '知识索引', position: 'right' },
      ],
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.vsDark,
      additionalLanguages: ['bash'],
    },
    footer: {
      style: 'light',
      links: [
        { label: '知识索引', to: '/docs/知识索引' },
        { label: 'C++ STL', to: '/docs/编程语言/C++ STL' },
      ],
      copyright: `嵌入式技术知识库 · ${new Date().getFullYear()}`,
    },
  },
};

export default config;
