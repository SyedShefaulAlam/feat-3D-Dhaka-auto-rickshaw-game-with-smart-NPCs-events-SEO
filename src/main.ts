import './styles/main.css';
import { UiController } from './ui/controller';

function injectRuntimeCanonicalSeo() {
  if (typeof window === 'undefined' || !window.location?.origin) return;
  const url = `${window.location.origin}${window.location.pathname}`;
  const setLink = (rel: string, attrs: Record<string, string>) => {
    const el = document.createElement('link');
    el.rel = rel;
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  };
  setLink('canonical', { href: url });
  setLink('alternate', { hreflang: 'bn', href: url });
  setLink('alternate', { hreflang: 'en', href: url });
  setLink('alternate', { hreflang: 'x-default', href: url });

  const ogUrl = document.createElement('meta');
  ogUrl.setAttribute('property', 'og:url');
  ogUrl.content = url;
  document.head.appendChild(ogUrl);
}

window.addEventListener('DOMContentLoaded', () => {
  injectRuntimeCanonicalSeo();
  new UiController();
});
