// Pages locales « service x ville » (ex. /deratisation-creteil/).
// Une page = un fichier Markdown dans src/content/locales/. Le nom du fichier devient l'URL.
// Le gabarit (photo, tarifs, méthodes, formulaire) vient de la page de service parente (src/data/pests.ts) ;
// le fichier apporte ce qui est propre à la ville : accroche, texte, quartiers, questions.
import { PESTS, type PestPageData } from '../data/pests';

export type LocalPage = {
  slug: string;
  path: string;
  service: string;
  pest: PestPageData;
  city: string;
  cityIn: string; // avec la préposition : « à Créteil », « au Kremlin-Bicêtre », « dans le Val-de-Marne »
  department: string;
  postalCode: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  lead: string;
  date: string;
  updated: string | null;
  areas: string[];
  faq: { q: string; a: string }[];
  html: string;
};

type MdModule = { frontmatter: Record<string, any>; compiledContent: () => string | Promise<string> };
const modules = import.meta.glob<MdModule>('../content/locales/*.md', { eager: true });

const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));

export const LOCAL_PAGES: LocalPage[] = (
  await Promise.all(
    Object.entries(modules).map(async ([file, mod]) => {
      const fm = mod.frontmatter || {};
      const slug = file.split('/').pop()!.replace(/\.md$/, '');
      const pest = PESTS[fm.service];
      if (!pest) throw new Error(`Page locale ${slug} : service inconnu « ${fm.service} » (attendu : ${Object.keys(PESTS).join(', ')})`);
      return {
        slug,
        path: `/${slug}/`,
        service: fm.service,
        pest,
        city: fm.city,
        cityIn: fm.cityIn,
        department: fm.department,
        postalCode: String(fm.postalCode || ''),
        h1: fm.h1,
        seoTitle: fm.seoTitle,
        seoDescription: fm.seoDescription,
        lead: fm.lead,
        date: iso(fm.date),
        updated: fm.updated ? iso(fm.updated) : null,
        areas: fm.areas || [],
        faq: fm.faq || [],
        html: await mod.compiledContent(),
      } as LocalPage;
    }),
  )
).sort((a, b) => a.city.localeCompare(b.city, 'fr') || a.service.localeCompare(b.service));

export const localsForService = (service: string) => LOCAL_PAGES.filter((l) => l.service === service);
