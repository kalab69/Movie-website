// Put this file in the project root, next to package.json (not inside src).
export const config = {
  // every page, but not files such as .js, .css or images
  matcher: ['/((?!_vercel/|assets/|.*\\..*).*)'],
};

const SITE_NAME = 'Novi Movies';
const TMDB_API_KEY = '18fff5e1b57ed556bacc51cd41ead165';
const MAX_LENGTH = 160;
// used only if index.html has no title or description
const DEFAULT_DESCRIPTION =
  'Discover popular movies, explore different genres and find your next favourite film on Vivo Movies.';

const GENRES = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  18: 'Drama', 14: 'Fantasy', 27: 'Horror', 10749: 'Romance', 878: 'Sci-Fi',
  53: 'Thriller',
};

// pages with their own title and description ("/" keeps the ones in index.html)
const PAGES = {
  '/movies': {
    title: `Movies - ${SITE_NAME}`,
    description: DEFAULT_DESCRIPTION,
  },
  '/tv': {
    title: `TV Shows - ${SITE_NAME}`,
    description: `Discover popular TV shows and find your next favourite series on ${SITE_NAME}.`,
  },
  '/search': {
    title: `Search - ${SITE_NAME}`,
    description: `Search for movies and TV shows on ${SITE_NAME}.`,
  },
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&(?!(amp|quot|lt|gt|#\d+|#x[\da-f]+);)/gi, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const shorten = (text) =>
  text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH).trimEnd()}...` : text;

// reads the title and description you already have in index.html
function readDefaults(html) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1].trim();
  const tag = html.match(/<meta[^>]+name=["']description["'][^>]*>/i)?.[0];
  const description = tag?.match(/content=(["'])([\s\S]*?)\1/i)?.[2];
  return { title, description };
}

async function getMeta(url, defaults) {
  const meta = {
    title: defaults.title || SITE_NAME,
    description: defaults.description || DEFAULT_DESCRIPTION,
    image: `${url.origin}/og-default.jpg`, // add this file to /public
    type: 'website',
  };

  Object.assign(meta, PAGES[url.pathname.replace(/(.)\/$/, '$1')]);

  // home, movies and TV pages use this week's trending backdrop
  const trending = { '/': 'movie', '/movies': 'movie', '/tv': 'tv' }[url.pathname];
  if (trending) {
    const res = await fetch(
      `https://api.themoviedb.org/3/trending/${trending}/week?api_key=${TMDB_API_KEY}`
    );
    if (res.ok) {
      const top = (await res.json()).results?.find((item) => item.backdrop_path);
      if (top) meta.image = `https://image.tmdb.org/t/p/w1280${top.backdrop_path}`;
    }
  }

  // movie pages: /movie/555 or /movies/555
  // TV pages: /tv/555, /tvshows/555 or /series/555
  const match = url.pathname.match(/^\/(movies?|tv|tvshows?|series)\/(\d+)/i);

  if (match) {
    const isMovie = match[1].toLowerCase().startsWith('movie');
    const res = await fetch(
      `https://api.themoviedb.org/3/${isMovie ? 'movie' : 'tv'}/${match[2]}?api_key=${TMDB_API_KEY}`
    );
    if (!res.ok) return meta;
    const item = await res.json();

    const name = item.title || item.name;
    const year = (item.release_date || item.first_air_date)?.slice(0, 4);
    meta.title = `${name}${year ? ` (${year})` : ''} - ${SITE_NAME}`;
    if (item.overview) meta.description = shorten(item.overview);
    if (item.backdrop_path) {
      meta.image = `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`;
    } else if (item.poster_path) {
      meta.image = `https://image.tmdb.org/t/p/w500${item.poster_path}`;
    }
    meta.type = isMovie ? 'video.movie' : 'video.tv_show';
  } else if (url.pathname.startsWith('/movies')) {
    const genre = GENRES[url.searchParams.get('genre')];
    if (genre) {
      meta.title = `${genre} Movies - ${SITE_NAME}`;
      meta.description = `Discover the best ${genre.toLowerCase()} movies on ${SITE_NAME}.`;
    }
  }

  return meta;
}

export default async function middleware(request) {
  // only page visits; analytics data is sent with POST and must pass through
  if (request.method !== 'GET') return;

  try {
    const url = new URL(request.url);
    const page = await fetch(new URL('/index.html', url.origin));
    if (!page.ok) return; // continue as normal
    const source = await page.text();
    const meta = await getMeta(url, readDefaults(source));

    const title = escapeHtml(meta.title);
    const description = escapeHtml(meta.description);
    const image = escapeHtml(meta.image);
    const pageUrl = escapeHtml(url.href);

    // the one official address for this page, ignoring tracking parameters
    const genreId = url.searchParams.get('genre');
    const canonical = escapeHtml(
      url.origin + url.pathname + (genreId && GENRES[genreId] ? `?genre=${genreId}` : '')
    );

    const tags = `
    <link rel="canonical" href="${canonical}">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <meta property="og:site_name" content="${SITE_NAME}">
    <meta property="og:type" content="${meta.type}">
    <meta property="og:url" content="${pageUrl}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${image}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">
  `;

    // Remove the default tags from index.html so there are no duplicates
    const html = source
      .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, '')
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta[^>]+(name|property)=["'](description|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, '')
      .replace('</head>', () => `${tags}</head>`);

    return new Response(html, {
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  } catch (error) {
    console.error(error);
    // returning nothing lets Vercel serve the page as usual
  }
}