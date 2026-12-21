// Free, open-access research articles for the Library.
// Sources (both free, no API key, browser CORS enabled):
//   - Europe PMC (open-access subset of PubMed / PubMed Central)  https://europepmc.org
//   - DOAJ, the Directory of Open Access Journals                  https://doaj.org

export interface JournalArticle {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  abstract: string;
  url: string; // free full-text link
  source: 'Europe PMC' | 'DOAJ';
  doi?: string;
}

export interface JournalPage {
  articles: JournalArticle[];
  total: number;
  hasMore: boolean;
  epmcNextCursor?: string;
}

export interface JournalTopic {
  key: string;
  labelEn: string;
  labelBn: string;
  query: string;
}

export const JOURNAL_TOPICS: JournalTopic[] = [
  { key: 'recovery', labelEn: 'Addiction recovery', labelBn: 'আসক্তি থেকে মুক্তি', query: 'addiction recovery' },
  { key: 'cbt', labelEn: 'CBT for addiction', labelBn: 'সিবিটি থেরাপি', query: 'cognitive behavioral therapy substance use' },
  { key: 'relapse', labelEn: 'Relapse prevention', labelBn: 'রিল্যাপ্স প্রতিরোধ', query: 'relapse prevention' },
  { key: 'mindfulness', labelEn: 'Mindfulness', labelBn: 'মাইন্ডফুলনেস', query: 'mindfulness addiction' },
  { key: 'craving', labelEn: 'Cravings & urges', labelBn: 'তীব্র ইচ্ছা', query: 'craving substance use' },
  { key: 'depression', labelEn: 'Depression & anxiety', labelBn: 'বিষণ্ণতা ও উদ্বেগ', query: 'depression anxiety substance use disorder' },
  { key: 'family', labelEn: 'Family support', labelBn: 'পরিবারের সহায়তা', query: 'family support addiction' },
  { key: 'youth', labelEn: 'Youth & students', labelBn: 'তরুণ ও শিক্ষার্থী', query: 'adolescent substance use prevention' },
  { key: 'sleep', labelEn: 'Sleep', labelBn: 'ঘুম', query: 'sleep substance use recovery' },
  { key: 'bangladesh', labelEn: 'Bangladesh', labelBn: 'বাংলাদেশ', query: 'Bangladesh drug addiction' },
];

// Well-known free (open-access) journals the user can browse directly.
export const FREE_JOURNALS: { name: string; publisher: string; url: string }[] = [
  { name: 'Addiction Science & Clinical Practice', publisher: 'BMC / Springer Nature', url: 'https://ascpjournal.biomedcentral.com/' },
  { name: 'Substance Abuse Treatment, Prevention, and Policy', publisher: 'BMC / Springer Nature', url: 'https://substanceabusepolicy.biomedcentral.com/' },
  { name: 'Harm Reduction Journal', publisher: 'BMC / Springer Nature', url: 'https://harmreductionjournal.biomedcentral.com/' },
  { name: 'BMC Psychiatry', publisher: 'BMC / Springer Nature', url: 'https://bmcpsychiatry.biomedcentral.com/' },
  { name: 'Frontiers in Psychiatry (Addictive Disorders)', publisher: 'Frontiers', url: 'https://www.frontiersin.org/journals/psychiatry/sections/addictive-disorders' },
  { name: 'JMIR Mental Health', publisher: 'JMIR Publications', url: 'https://mental.jmir.org/' },
  { name: 'PLOS ONE (Mental health)', publisher: 'PLOS', url: 'https://journals.plos.org/plosone/browse/mental_health' },
  { name: 'Addictive Behaviors Reports', publisher: 'Elsevier (open access)', url: 'https://www.sciencedirect.com/journal/addictive-behaviors-reports' },
  { name: 'Drug and Alcohol Dependence Reports', publisher: 'Elsevier (open access)', url: 'https://www.sciencedirect.com/journal/drug-and-alcohol-dependence-reports' },
  { name: 'Journal of Behavioral Addictions', publisher: 'Akadémiai Kiadó', url: 'https://akjournals.com/view/journals/2006/2006-overview.xml' },
  { name: 'Directory of Open Access Journals', publisher: 'DOAJ (search 20,000+ free journals)', url: 'https://doaj.org/search/journals?source=%7B%22query%22%3A%7B%22query_string%22%3A%7B%22query%22%3A%22addiction%22%7D%7D%7D' },
  { name: 'Europe PMC open-access collection', publisher: 'EMBL-EBI', url: 'https://europepmc.org/search?query=addiction%20recovery%20AND%20OPEN_ACCESS%3Ay' },
];

const EPMC_URL = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const DOAJ_URL = 'https://doaj.org/api/search/articles/';
const PAGE_SIZE = 20;
const CACHE_PREFIX = 'pathway_journals_v1:';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function stripTags(s: unknown): string {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function safeHttpUrl(url: unknown): string {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

async function fetchJson(url: string, timeoutMs = 15000): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function mapEuropePmc(r: any): JournalArticle | null {
  const title = stripTags(r?.title);
  if (!title) return null;
  const pmcid = r?.pmcid as string | undefined;
  const urls: any[] = r?.fullTextUrlList?.fullTextUrl || [];
  const freeUrl = urls.find((u) => /free|open/i.test(String(u?.availability || '')) && u?.documentStyle === 'html')
    || urls.find((u) => /free|open/i.test(String(u?.availability || '')));
  const url = pmcid
    ? `https://europepmc.org/article/PMC/${pmcid}`
    : safeHttpUrl(freeUrl?.url) || `https://europepmc.org/article/${r?.source || 'MED'}/${r?.id}`;
  return {
    id: `epmc-${r?.source || 'X'}-${r?.id}`,
    title,
    authors: stripTags(r?.authorString),
    journal: stripTags(r?.journalInfo?.journal?.title || r?.journalTitle || r?.bookOrReportDetails?.publisher || ''),
    year: String(r?.pubYear || ''),
    abstract: stripTags(r?.abstractText),
    url,
    source: 'Europe PMC',
    doi: r?.doi ? String(r.doi).toLowerCase() : undefined,
  };
}

function mapDoaj(r: any): JournalArticle | null {
  const b = r?.bibjson || {};
  const title = stripTags(b.title);
  if (!title) return null;
  const links: any[] = Array.isArray(b.link) ? b.link : [];
  const full = links.find((l) => String(l?.type).toLowerCase() === 'fulltext') || links[0];
  const doiId = (Array.isArray(b.identifier) ? b.identifier : []).find((i: any) => String(i?.type).toLowerCase() === 'doi');
  const doi = doiId?.id ? String(doiId.id).toLowerCase() : undefined;
  const url = safeHttpUrl(full?.url) || (doi ? `https://doi.org/${doi}` : `https://doaj.org/article/${r?.id}`);
  const authors = (Array.isArray(b.author) ? b.author : [])
    .map((a: any) => stripTags(a?.name))
    .filter(Boolean)
    .slice(0, 6)
    .join(', ');
  return {
    id: `doaj-${r?.id}`,
    title,
    authors,
    journal: stripTags(b?.journal?.title),
    year: String(b.year || ''),
    abstract: stripTags(b.abstract),
    url,
    source: 'DOAJ',
    doi,
  };
}

// Europe PMC paginates with cursorMark; remember the cursor for the next page of each query.
const epmcCursors = new Map<string, string>();

async function searchEuropePmc(query: string, page: number) {
  const cursorKey = `${query.toLowerCase()}|${page}`;
  const cursorMark = page === 1 ? '*' : epmcCursors.get(cursorKey);
  if (!cursorMark) return { articles: [] as JournalArticle[], total: 0, next: undefined as string | undefined };
  const q = `(${query}) AND OPEN_ACCESS:y AND HAS_ABSTRACT:y`;
  const params = new URLSearchParams({
    query: q,
    format: 'json',
    resultType: 'core',
    pageSize: String(PAGE_SIZE),
    cursorMark,
  });
  const data = await fetchJson(`${EPMC_URL}?${params.toString()}`);
  const next = data?.nextCursorMark && data.nextCursorMark !== cursorMark ? String(data.nextCursorMark) : undefined;
  if (next) epmcCursors.set(`${query.toLowerCase()}|${page + 1}`, next);
  const results: any[] = data?.resultList?.result || [];
  return {
    articles: results.map(mapEuropePmc).filter(Boolean) as JournalArticle[],
    total: Number(data?.hitCount || 0),
    next,
  };
}

async function searchDoaj(query: string, page: number) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
  const data = await fetchJson(`${DOAJ_URL}${encodeURIComponent(query)}?${params.toString()}`);
  const results: any[] = data?.results || [];
  return {
    articles: results.map(mapDoaj).filter(Boolean) as JournalArticle[],
    total: Number(data?.total || 0),
  };
}

function readCache(key: string): JournalPage | null {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.t > CACHE_TTL_MS) return null;
    return parsed.v as JournalPage;
  } catch {
    return null;
  }
}

function writeCache(key: string, value: JournalPage) {
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ t: Date.now(), v: value }));
  } catch {
    /* storage full or blocked: ignore */
  }
}

/**
 * Search free, open-access journal articles from Europe PMC and DOAJ at the same time.
 * If one source is down the other still returns results. Throws only if both fail.
 */
export async function searchFreeJournals(query: string, page = 1): Promise<JournalPage> {
  const q = query.trim() || 'addiction recovery';
  const cacheKey = `${q.toLowerCase()}|${page}`;
  const cached = readCache(cacheKey);
  if (cached) {
    if (cached.epmcNextCursor) epmcCursors.set(`${q.toLowerCase()}|${page + 1}`, cached.epmcNextCursor);
    return cached;
  }

  const [epmc, doaj] = await Promise.allSettled([searchEuropePmc(q, page), searchDoaj(q, page)]);
  if (epmc.status === 'rejected' && doaj.status === 'rejected') {
    throw new Error('Could not reach the free journal libraries. Please check your internet and try again.');
  }

  const a = epmc.status === 'fulfilled' ? epmc.value : { articles: [] as JournalArticle[], total: 0, next: undefined };
  const b = doaj.status === 'fulfilled' ? doaj.value : { articles: [], total: 0 };

  // Interleave the two sources so the list feels mixed, and drop duplicates by DOI / title.
  const seen = new Set<string>();
  const merged: JournalArticle[] = [];
  const max = Math.max(a.articles.length, b.articles.length);
  for (let i = 0; i < max; i++) {
    for (const art of [a.articles[i], b.articles[i]]) {
      if (!art) continue;
      const key = art.doi || art.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(art);
    }
  }

  const result: JournalPage = {
    articles: merged,
    total: a.total + b.total,
    hasMore: page * PAGE_SIZE < Math.max(a.total, b.total),
    epmcNextCursor: a.next,
  };
  if (merged.length === 0 && (epmc.status === 'rejected' || doaj.status === 'rejected')) {
    // One source failed and the other found nothing: don't cache an empty page.
    return result;
  }
  writeCache(cacheKey, result);
  return result;
}
