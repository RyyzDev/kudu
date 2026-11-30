import cheerio from 'cheerio';
import * as FileSystem from 'expo-file-system';
import { layananFstApi } from './layananFstApi';
import { setLayananFstLoggedIn } from './layananFstAuthService';
import {
  SosmedFeedResult,
  SosmedPost,
  SosmedPostDetailResult,
  SosmedUserProfileDetail,
  SosmedComment,
  SosmedUserProfile,
  SosmedSearchUser,
  SosmedMedia,
} from './layananFstTypes';

export interface LayananFstBridgeRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  responseType?: 'text' | 'base64';
}

export interface LayananFstBridgeResponse {
  status: number;
  ok: boolean;
  text: string;
  data?: any;
  contentType?: string;
  contentDisposition?: string;
}

export type LayananFstBridgeRequest = (
  url: string,
  options?: LayananFstBridgeRequestOptions
) => Promise<LayananFstBridgeResponse>;

let _bridgeRequest: LayananFstBridgeRequest | null = null;
let _bridgeUpload:
  | ((params: {
      content: string;
      visibility: string;
      csrfToken: string;
      files: Array<{ name: string; type: string; base64: string }>;
    }) => Promise<LayananFstBridgeResponse>)
  | null = null;

export function setLayananFstBridge(
  bridge: {
    request: LayananFstBridgeRequest;
    uploadPost?: (params: {
      content: string;
      visibility: string;
      csrfToken: string;
      files: Array<{ name: string; type: string; base64: string }>;
    }) => Promise<LayananFstBridgeResponse>;
  } | null
) {
  _bridgeRequest = bridge ? bridge.request : null;
  _bridgeUpload = bridge?.uploadPost ? bridge.uploadPost : null;
}

export async function fetchLayananFstHtml(url: string): Promise<string> {
  let html = '';

  if (_bridgeRequest) {
    console.log(`[FST-HTML] Bridge request → ${url}`);
    const startMs = Date.now();
    const res = await _bridgeRequest(url, { method: 'GET' });
    const elapsed = Date.now() - startMs;
    if (res && res.text) {
      html = res.text;
      console.log(`[FST-HTML] Bridge OK: ${url} (${elapsed}ms, ${html.length} chars)`);
    } else {
      console.warn(`[FST-HTML] Bridge empty response: ${url} (${elapsed}ms)`);
      throw new Error('Gagal mengambil data dari Layanan FST');
    }
  } else {
    console.log(`[FST-HTML] No bridge, using axios → ${url}`);
    const response = await layananFstApi.get(url);
    html = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    console.log(`[FST-HTML] Axios OK: ${url} (${html.length} chars)`);
  }

  // Cek apakah server me-redirect ke halaman login (khusus jika bukan fallback publik)
  if (
    typeof html === 'string' &&
    html.includes('form') &&
    html.includes('name="email"') &&
    html.includes('cf-turnstile') &&
    !url.includes('/public/')
  ) {
    await setLayananFstLoggedIn(false);
    throw new Error('Sesi Layanan FST telah kedaluwarsa. Silakan masuk kembali.');
  }

  return html;
}

export async function fetchLayananFstBinary(url: string): Promise<LayananFstBridgeResponse> {
  if (!_bridgeRequest) {
    throw new Error('Koneksi Layanan FST belum siap. Silakan kembali dan coba lagi.');
  }
  const res = await _bridgeRequest(url, {
    method: 'GET',
    responseType: 'base64',
    headers: { Accept: 'application/pdf,*/*' },
  });
  const ct = (res.contentType || '').toLowerCase();
  if (
    ct.includes('text/html') &&
    res.text.includes('name="email"') &&
    res.text.includes('cf-turnstile')
  ) {
    await setLayananFstLoggedIn(false);
    throw new Error('Sesi Layanan FST telah kedaluwarsa. Silakan masuk kembali.');
  }
  return res;
}

// ============================================================================
// 2-MINUTE IN-MEMORY LOCAL CACHE
// ============================================================================
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

interface CacheEntry<T> {
  data: T;
  cachedAt: number;
}

let _feedCache = new Map<string, CacheEntry<SosmedFeedResult>>();
const _postDetailCache = new Map<string, CacheEntry<SosmedPostDetailResult>>();
const _userProfileCache = new Map<string, CacheEntry<SosmedUserProfileDetail>>();

export function invalidateSosmedCache(): void {
  _feedCache.clear();
  _postDetailCache.clear();
  _userProfileCache.clear();
}

export function invalidateFeedCache(): void {
  _feedCache.clear();
}

export function invalidatePostDetailCache(code?: string): void {
  if (code) {
    _postDetailCache.delete(code);
  } else {
    _postDetailCache.clear();
  }
}

export function invalidateUserProfileCache(username?: string): void {
  if (username) {
    _userProfileCache.delete(username.toLowerCase());
  } else {
    _userProfileCache.clear();
  }
}

// ============================================================================
// FETCH SOSMED FEED (WITH 2-MIN CACHE & MANUAL RELOAD CACHE MISS)
// ============================================================================
export async function fetchSosmedFeed(options?: {
  forceRefresh?: boolean;
  pageUrl?: string;
  tab?: 'all' | 'following';
}): Promise<SosmedFeedResult> {
  const forceRefresh = options?.forceRefresh ?? false;
  const pageUrl = options?.pageUrl;
  const tab = options?.tab === 'following' ? 'following' : 'all';
  const cacheKey = tab;

  // Caching otomatis 2 menit untuk halaman pertama per filter tab.
  // Selalu cache miss jika reload manual (forceRefresh = true) atau saat pagination.
  if (!forceRefresh && !pageUrl) {
    const cached = _feedCache.get(cacheKey);
    if (cached) {
      const isFresh = Date.now() - cached.cachedAt < CACHE_TTL_MS;
      if (isFresh) {
        return cached.data;
      }
      _feedCache.delete(cacheKey);
    }
  }

  const endpoint =
    pageUrl || (tab === 'following' ? '/pages/sosmed?tab=following' : '/pages/sosmed');
  const html = await fetchLayananFstHtml(endpoint);
  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  // 1. Current user profile
  let currentUser: SosmedUserProfile | undefined;
  const profileCard = $('.col-lg-4, .col-md-4').find('.card').first();
  if (profileCard.length > 0) {
    const name = profileCard.find('h6 a, h6').first().text().trim();
    const handleText = profileCard.find('small.text-muted').first().text().trim();
    const [username, prodi] = handleText.split('•').map(s => s.trim());
    const counts = profileCard
      .find('.font-weight-bold')
      .map((_, el) => $(el).text().trim())
      .get();
    const avatar = profileCard.find('img').first().attr('src') || '';
    const profileUrl = profileCard.find('a').first().attr('href') || '';

    if (name) {
      currentUser = {
        name,
        username: username || '',
        prodi: prodi || '',
        avatar,
        postsCount: Number(counts[1]) || 0,
        followersCount: Number(counts[2]) || 0,
        followingCount: Number(counts[3]) || 0,
        profileUrl,
      };
    }
  }

  // 2. Recommended users
  const recommendedUsers: SosmedSearchUser[] = [];
  $('.list-group-item').each((_, el) => {
    const name = $(el).find('.font-weight-bold').first().text().trim();
    const prodi = $(el).find('small.text-muted').first().text().trim();
    const avatar = $(el).find('img').attr('src') || '';
    const profileUrl = $(el).find('a').first().attr('href') || '';
    const btn = $(el).find('button[onclick*="toggleFollow"]');
    const followOnclick = btn.attr('onclick') || '';
    const matchId = followOnclick.match(/toggleFollow\((\d+)/);

    if (name && matchId) {
      recommendedUsers.push({
        id: Number(matchId[1]),
        name,
        prodi,
        avatar,
        profile_url: profileUrl,
        is_following: btn.text().includes('Mengikuti'),
      });
    }
  });

  // 3. Posts
  const posts: SosmedPost[] = [];
  $('.post-card').each((i, el) => {
    const authorName = $(el).find('a.text-dark.font-weight-bold').first().text().trim();
    const authorAvatar = $(el).find('img').first().attr('src') || '';
    const authorProdi = $(el).find('.badge-light, .badge').first().text().trim();
    const authorProfileUrl = $(el).find('a').first().attr('href') || '';
    const createdAt = $(el).find('small.text-muted').first().text().replace(/^[•\s]+/, '').trim();
    const content = $(el).find('.mt-3.text-dark').text().trim();
    const visibility = $(el).find('.badge.bg-success, .badge.bg-secondary').first().text().trim() || 'Publik';
    const verifiedBadge = $(el).find('.badge:has(.fa-shield-check)').text().trim() || undefined;

    const likeBtn = $(el).find('button[onclick*="toggleLike"]');
    const likeOnclick = likeBtn.attr('onclick') || '';
    const likeMatch = likeOnclick.match(/toggleLike\((\d+)/);
    const id = likeMatch ? Number(likeMatch[1]) : i;
    const isLiked = likeBtn.find('i').hasClass('fas') || likeBtn.hasClass('text-danger');
    const likesCount = Number(likeBtn.find('.like-count').text().trim()) || 0;

    // Ekstraksi kode utasan (postCode) yang tangguh untuk semua tipe postingan
    const shareBtn = $(el).find('button[onclick*="copyLink"]');
    const shareOnclick = shareBtn.attr('onclick') || '';
    const shareMatch = shareOnclick.match(/copyLink\('([^']+)'\)/);
    const rawShareUrl = shareMatch ? shareMatch[1] : '';

    const commentLink = $(el).find('a[href*="/post/"]').first();
    const commentHref = commentLink.attr('href') || '';
    const commentsCount = Number($(el).find('a[href*="/post/"] span, a.btn span').first().text().trim()) || 0;

    let extractedCode = '';
    if (rawShareUrl) {
      const m = rawShareUrl.match(/\/sosmed\/post\/([a-zA-Z0-9_-]+)/);
      if (m && m[1]) extractedCode = m[1];
    }
    if (!extractedCode && commentHref) {
      const m = commentHref.match(/\/sosmed\/post\/([a-zA-Z0-9_-]+)/) || commentHref.match(/\/post\/([a-zA-Z0-9_-]+)/);
      if (m && m[1]) extractedCode = m[1];
    }

    const code = extractedCode || (rawShareUrl ? rawShareUrl.split('/').pop()?.split('?')[0]?.split('#')[0] : '') || String(id);
    const shareUrl = rawShareUrl || `https://layanan-fst.uinjakarta.id/public/sosmed/post/${code}`;

    const deleteBtn = $(el).find('button[onclick*="deletePost"]');
    const canDelete = deleteBtn.length > 0;
    const deleteOnclick = deleteBtn.attr('onclick') || '';
    const deleteMatch = deleteOnclick.match(/deletePost\('([^']+)'/);
    const deleteUrl = deleteMatch ? deleteMatch[1] : undefined;

    // Attachments / Media (Gambar & Dokumen)
    const media: SosmedMedia[] = [];
    const seenMediaUrls = new Set<string>();

    $(el).find('.mt-3.row a, a[href*="/public/sosmed/media/"], a[href*="/media/"]').each((_, m) => {
      let rawUrl = $(m).attr('href') || '';
      const img = $(m).find('img').attr('src');
      let url = img || rawUrl;
      if (url) {
        if (url.startsWith('/')) url = 'https://layanan-fst.uinjakarta.id' + url;
        if (!seenMediaUrls.has(url)) {
          seenMediaUrls.add(url);
          media.push({
            type: (img || /\.(jpeg|jpg|png|gif|webp)$/i.test(url)) ? 'image' : 'file',
            url,
            name: $(m).text().trim() || undefined,
          });
        }
      }
    });

    $(el).find('.mt-3.row img, img.img-fluid').each((_, imgEl) => {
      let src = $(imgEl).attr('src') || '';
      if (src && !$(imgEl).hasClass('rounded-circle')) {
        if (src.startsWith('/')) src = 'https://layanan-fst.uinjakarta.id' + src;
        if (!seenMediaUrls.has(src)) {
          seenMediaUrls.add(src);
          media.push({
            type: 'image',
            url: src,
            name: $(imgEl).attr('alt') || undefined,
          });
        }
      }
    });

    if (authorName && (content || media.length > 0)) {
      posts.push({
        id,
        code,
        author: {
          name: authorName,
          username: authorProfileUrl.split('/').pop() || '',
          prodi: authorProdi,
          avatar: authorAvatar,
          profileUrl: authorProfileUrl,
        },
        createdAt,
        content,
        visibility,
        verifiedBadge,
        likesCount,
        isLiked,
        commentsCount,
        shareUrl,
        canDelete,
        deleteUrl,
        media,
      });
    }
  });

  const nextBtn = $('#btnCmsLoadMore');
  const nextPageUrl = nextBtn.attr('data-next-url') || null;

  const result: SosmedFeedResult = {
    posts,
    currentUser,
    recommendedUsers,
    csrfToken,
    nextPageUrl,
  };

  // Simpan ke cache jika request halaman pertama
  if (!pageUrl) {
    _feedCache.set(cacheKey, {
      data: result,
      cachedAt: Date.now(),
    });
  }

  return result;
}

// ============================================================================
// FETCH POST DETAIL (WITH 2-MIN CACHE & MANUAL RELOAD CACHE MISS)
// ============================================================================
export async function fetchPostDetail(
  postCode: string,
  options?: { forceRefresh?: boolean }
): Promise<SosmedPostDetailResult> {
  const forceRefresh = options?.forceRefresh ?? false;
  const cleanCode = (postCode || '').trim();

  if (!cleanCode) {
    throw new Error('Kode postingan tidak valid');
  }

  if (!forceRefresh && _postDetailCache.has(cleanCode)) {
    const entry = _postDetailCache.get(cleanCode)!;
    if (Date.now() - entry.cachedAt < CACHE_TTL_MS) {
      return entry.data;
    }
    _postDetailCache.delete(cleanCode);
  }

  let html = '';
  // 1. Coba ambil dari /pages/sosmed/post/${cleanCode} jika user login
  try {
    html = await fetchLayananFstHtml(`/pages/sosmed/post/${cleanCode}`);
    const $test = cheerio.load(html);
    const hasPost =
      $test('.thread-card, .post-card, .card').length > 0 &&
      $test('.text-dark, .font-weight-bold, .fw-bold').length > 0;
    if (!hasPost) {
      throw new Error('Post not found in pages route');
    }
  } catch {
    // 2. Fallback instan ke halaman publik (bisa diakses tanpa login)
    try {
      const pubRes = await layananFstApi.get(`/public/sosmed/post/${cleanCode}`);
      html = pubRes.data;
    } catch {
      html = await fetchLayananFstHtml(`/public/sosmed/post/${cleanCode}`);
    }
  }

  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  // 1. Main post (dukung .thread-card di public view maupun .post-card)
  const mainCard = $('.thread-card, .post-card, .card.elevation-2, .card').first();
  const authorName =
    mainCard
      .find('a.text-dark.fs-5, a.text-dark.fw-bold, a.text-dark.font-weight-bold, a.text-dark, h5 a, h5, .font-weight-bold, .fw-bold')
      .first()
      .text()
      .trim() || 'Pengguna FST';

  let authorAvatar = mainCard.find('img').first().attr('src') || '';
  if (authorAvatar.startsWith('/')) {
    authorAvatar = 'https://layanan-fst.uinjakarta.id' + authorAvatar;
  }
  if (!authorAvatar) {
    authorAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=1e3a8a&color=fff`;
  }

  const authorMeta = mainCard.find('small.text-muted').first().text().trim();
  const prodiBadge = mainCard.find('.badge.bg-light, .badge').first().text().trim();
  const createdAt = authorMeta.replace(/^[•\s]+/, '').trim();
  const authorProfileUrl = mainCard.find('a').first().attr('href') || '';

  const content =
    mainCard
      .find('div.mt-4.text-dark, div.mt-3.text-dark, div[style*="pre-line"], .card-text, .mt-3.text-dark')
      .first()
      .text()
      .trim();

  const likeBtn = mainCard.find('button[onclick*="toggleLike"]');
  const likeOnclick = likeBtn.attr('onclick') || '';
  const likeMatch = likeOnclick.match(/toggleLike\((\d+)/);
  const parentIdInput = $('input[name="parent_id"]').val();
  const id = likeMatch ? Number(likeMatch[1]) : (Number(parentIdInput) || 0);

  const isLiked = likeBtn.find('i').hasClass('fas') || likeBtn.hasClass('text-danger');

  const likesText = mainCard.find('.fa-heart').parent().text().trim();
  const likesCount =
    Number(mainCard.find('strong.text-dark').first().text().trim()) ||
    parseInt(likesText.match(/(\d+)/)?.[1] || '0', 10) ||
    0;

  const commentsText = mainCard.find('.fa-comment').parent().text().trim();
  const commentsCount =
    Number(mainCard.find('strong.text-dark').eq(1).text().trim()) ||
    parseInt(commentsText.match(/(\d+)/)?.[1] || '0', 10) ||
    0;

  const deleteBtn = mainCard.find('button[onclick*="deletePost"]');
  const canDelete = deleteBtn.length > 0;
  const deleteOnclick = deleteBtn.attr('onclick') || '';
  const deleteMatch = deleteOnclick.match(/deletePost\('([^']+)'/);
  const deleteUrl = deleteMatch ? deleteMatch[1] : undefined;

  // Attachments / Media (Gambar & Dokumen)
  const media: SosmedMedia[] = [];
  const seenMediaUrls = new Set<string>();

  mainCard.find('img, a[href*="/media/"], a[href*="/sosmed/media/"]').each((_, elMedia) => {
    let rawHref = $(elMedia).attr('href') || '';
    let rawSrc = $(elMedia).attr('src') || '';
    let url = rawSrc || rawHref;
    if (
      $(elMedia).hasClass('rounded-circle') ||
      url.includes('ui-avatars.com') ||
      url.includes('favicons') ||
      url.includes('logo') ||
      url.includes('adminlte')
    ) {
      return;
    }
    if (url) {
      if (url.startsWith('/')) url = 'https://layanan-fst.uinjakarta.id' + url;
      if (!seenMediaUrls.has(url)) {
        seenMediaUrls.add(url);
        const isImg =
          rawSrc || /\.(jpeg|jpg|png|gif|webp)$/i.test(url) || url.includes('/media/');
        media.push({
          type: isImg ? 'image' : 'file',
          url,
          name: $(elMedia).attr('alt') || $(elMedia).text().trim() || undefined,
        });
      }
    }
  });

  const post: SosmedPost = {
    id,
    code: cleanCode,
    author: {
      name: authorName,
      username: authorProfileUrl.split('/').pop() || '',
      prodi: prodiBadge || '',
      avatar: authorAvatar,
      profileUrl: authorProfileUrl,
    },
    createdAt,
    content,
    visibility: 'Publik',
    likesCount,
    isLiked,
    commentsCount,
    shareUrl: `https://layanan-fst.uinjakarta.id/public/sosmed/post/${cleanCode}`,
    canDelete,
    deleteUrl,
    media,
  };

  // 2. Comments / Replies
  const comments: SosmedComment[] = [];
  $('.reply-card, .card:not(:first-child)').each((i, el) => {
    if ($(el).hasClass('thread-card')) return;
    const name = $(el).find('a.text-dark.fw-bold, a.text-dark, .font-weight-bold, strong').first().text().trim();
    if (!name || name === 'Berikan Balasan') return;

    const commentTime = $(el).find('small.text-muted').first().text().replace(/^[•\s]+/, '').trim();
    const commentText = $(el).find('div.mt-2.text-dark, .mt-1.text-dark, div[style*="pre-line"], .card-body div.text-dark').last().text().trim();
    let avatar = $(el).find('img').first().attr('src') || '';
    if (avatar.startsWith('/')) {
      avatar = 'https://layanan-fst.uinjakarta.id' + avatar;
    }

    const delBtn = $(el).find('button[onclick*="deleteReply"]');
    const delOnclick = delBtn.attr('onclick') || '';
    const delMatch = delOnclick.match(/deleteReply\('([^']+)',\s*(\d+)\)/);

    if (name && commentText) {
      comments.push({
        id: delMatch ? Number(delMatch[2]) : i,
        author: {
          name,
          avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1e3a8a&color=fff`,
        },
        createdAt: commentTime,
        content: commentText,
        canDelete: delBtn.length > 0,
        deleteUrl: delMatch ? delMatch[1] : undefined,
      });
    }
  });

  const result: SosmedPostDetailResult = {
    post,
    comments,
    csrfToken,
  };

  _postDetailCache.set(postCode, {
    data: result,
    cachedAt: Date.now(),
  });

  return result;
}

// ============================================================================
// FETCH USER PROFILE & POSTS
// ============================================================================
export async function fetchUserProfile(
  username: string,
  forceRefresh = false
): Promise<SosmedUserProfileDetail> {
  const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');

  if (!forceRefresh) {
    const cached = _userProfileCache.get(cleanUsername);
    if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
      return cached.data;
    }
  } else {
    _userProfileCache.delete(cleanUsername);
  }

  let html = '';
  // 1. Coba ambil dari /pages/sosmed/user/${cleanUsername} jika user login
  try {
    html = await fetchLayananFstHtml(`/pages/sosmed/user/${cleanUsername}`);
    const $test = cheerio.load(html);
    const hasProfile = $test('.profile-card, .post-card, .card').length > 0;
    if (!hasProfile) {
      throw new Error('Profile not found in pages route');
    }
  } catch {
    // 2. Fallback instan ke halaman publik
    try {
      const pubRes = await layananFstApi.get(`/public/sosmed/user/${cleanUsername}`);
      html = pubRes.data;
    } catch {
      html = await fetchLayananFstHtml(`/public/sosmed/user/${cleanUsername}`);
    }
  }

  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  // Parse Profile Header
  const profileCard = $('.profile-card').first();
  const name =
    profileCard.find('h3').first().text().trim() ||
    $('h3.fw-bold.text-dark').first().text().trim() ||
    $('title').text().replace(/Profil\s+|[\s-]+Layanan\s+FST.*/gi, '').trim() ||
    cleanUsername;

  const handle =
    profileCard.find('span.text-muted').first().text().trim() || `@${cleanUsername}`;

  let avatar = profileCard.find('img').first().attr('src') || '';
  if (avatar.startsWith('/')) {
    avatar = 'https://layanan-fst.uinjakarta.id' + avatar;
  }
  if (!avatar) {
    avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1e3a8a&color=fff&size=128`;
  }

  let prodi = '';
  let role = '';
  profileCard.find('.badge').each((_, el) => {
    const t = $(el).text().trim();
    if ($(el).find('.fa-graduation-cap').length || (!prodi && t.length > 2)) {
      prodi = t;
    } else if ($(el).find('.fa-user-graduate').length || (!role && t.length > 2)) {
      role = t;
    }
  });

  let postsCount = 0;
  let followersCount = 0;
  let followingCount = 0;

  $('.stat-box').each((_, el) => {
    const text = $(el).text();
    const num = parseInt($(el).find('.fs-4').text().trim(), 10) || 0;
    if (/postingan|utasan/i.test(text)) postsCount = num;
    else if (/pengikut/i.test(text)) followersCount = num;
    else if (/mengikuti/i.test(text)) followingCount = num;
  });

  // Check Follow button status & userId
  const followBtn = profileCard.find('button[onclick*="toggleFollow"], a[onclick*="toggleFollow"]');
  const followOnclick = followBtn.attr('onclick') || '';
  const followMatch = followOnclick.match(/toggleFollow(?:User)?\((\d+)/);
  const userId = followMatch ? Number(followMatch[1]) : undefined;
  const isFollowing =
    followBtn.text().toLowerCase().includes('mengikuti') ||
    followBtn.hasClass('btn-secondary');

  // Parse Posts
  const posts: SosmedPost[] = [];
  $('.post-card, .thread-card').each((i, el) => {
    const authorName =
      $(el).find('strong.text-dark, .font-weight-bold, a.text-dark').first().text().trim() ||
      name;
    let authorAvatar = $(el).find('img').first().attr('src') || avatar;
    if (authorAvatar.startsWith('/')) {
      authorAvatar = 'https://layanan-fst.uinjakarta.id' + authorAvatar;
    }
    const createdAt = $(el)
      .find('small.text-muted')
      .first()
      .text()
      .replace(/^[•\s]+/, '')
      .trim();
    const content = $(el)
      .find('div.mt-3.text-dark, div[style*="pre-line"], .card-text')
      .first()
      .text()
      .trim();

    const postLink = $(el).find('a[href*="/post/"]').attr('href') || '';
    const codeMatch = postLink.match(/\/post\/([a-zA-Z0-9_-]+)/);
    const code = codeMatch ? codeMatch[1] : String(i);

    const likeBtn = $(el).find('button[onclick*="toggleLike"], a.btn:has(.fa-heart)');
    const likeOnclick = likeBtn.attr('onclick') || '';
    const likeMatch = likeOnclick.match(/toggleLike\((\d+)/);
    const postId = likeMatch ? Number(likeMatch[1]) : i;
    const isLiked = likeBtn.find('i').hasClass('fas') || likeBtn.hasClass('text-danger');

    const likesText = $(el).find('.fa-heart').parent().text().trim();
    const likesCount =
      parseInt(likesText.match(/(\d+)/)?.[1] || '0', 10) || 0;

    const commentsText = $(el).find('.fa-comment').parent().text().trim();
    const commentsCount =
      parseInt(commentsText.match(/(\d+)/)?.[1] || '0', 10) || 0;

    const deleteBtn = $(el).find('button[onclick*="deletePost"]');
    const canDelete = deleteBtn.length > 0;
    const deleteOnclick = deleteBtn.attr('onclick') || '';
    const deleteMatch = deleteOnclick.match(/deletePost\('([^']+)'/);
    const deleteUrl = deleteMatch ? deleteMatch[1] : undefined;

    // Attachments / Media
    const media: SosmedMedia[] = [];
    const seenMediaUrls = new Set<string>();

    $(el).find('img, a[href*="/media/"], a[href*="/sosmed/media/"]').each((_, elMedia) => {
      let rawHref = $(elMedia).attr('href') || '';
      let rawSrc = $(elMedia).attr('src') || '';
      let mUrl = rawSrc || rawHref;
      if (
        $(elMedia).hasClass('rounded-circle') ||
        mUrl.includes('ui-avatars.com') ||
        mUrl.includes('favicons') ||
        mUrl.includes('logo') ||
        mUrl.includes('adminlte')
      ) {
        return;
      }
      if (mUrl) {
        if (mUrl.startsWith('/')) mUrl = 'https://layanan-fst.uinjakarta.id' + mUrl;
        if (!seenMediaUrls.has(mUrl)) {
          seenMediaUrls.add(mUrl);
          const isImg =
            rawSrc || /\.(jpeg|jpg|png|gif|webp)$/i.test(mUrl) || mUrl.includes('/media/');
          media.push({
            type: isImg ? 'image' : 'file',
            url: mUrl,
            name: $(elMedia).attr('alt') || $(elMedia).text().trim() || undefined,
          });
        }
      }
    });

    if (content || media.length > 0) {
      posts.push({
        id: postId,
        code,
        author: {
          name: authorName,
          username: cleanUsername,
          prodi,
          avatar: authorAvatar,
          profileUrl: `https://layanan-fst.uinjakarta.id/public/sosmed/user/${cleanUsername}`,
        },
        createdAt,
        content,
        visibility: 'Publik',
        likesCount,
        isLiked,
        commentsCount,
        canDelete,
        deleteUrl,
        media,
        shareUrl: `https://layanan-fst.uinjakarta.id/public/sosmed/post/${code}`,
      });
    }
  });

  const result: SosmedUserProfileDetail = {
    id: userId,
    name,
    username: cleanUsername,
    handle,
    avatar,
    prodi: prodi || 'Civitas FST',
    role: role || 'Mahasiswa / Civitas',
    postsCount: postsCount || posts.length,
    followersCount,
    followingCount,
    isFollowing,
    posts,
    csrfToken,
  };

  _userProfileCache.set(cleanUsername, {
    data: result,
    cachedAt: Date.now(),
  });

  return result;
}

// ============================================================================
// MUTATIONS (LIKE, FOLLOW, POST, REPLY, DELETE)
// ============================================================================
export async function toggleLikePost(
  postId: number,
  csrfToken: string
): Promise<{ success: boolean; is_liked?: boolean; likes_count?: number }> {
  let data: any;

  if (_bridgeRequest) {
    const res = await _bridgeRequest(`/pages/sosmed/post/${postId}/like`, {
      method: 'POST',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest',
        Accept: 'application/json',
      },
    });
    data = res.data || { success: res.ok };
  } else {
    const response = await layananFstApi.post(
      `/pages/sosmed/post/${postId}/like`,
      {},
      {
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          Accept: 'application/json',
        },
      }
    );
    data = response.data;
  }

  // Perbarui cache feed lokal jika tersedia
  _feedCache.forEach(entry => {
    entry.data.posts = entry.data.posts.map(p => {
      if (p.id === postId && data.likes_count !== undefined) {
        return {
          ...p,
          isLiked: !!data.is_liked,
          likesCount: data.likes_count,
        };
      }
      return p;
    });
  });

  return data;
}

export async function toggleFollowUser(
  userId: number,
  csrfToken: string
): Promise<{ success: boolean; is_following?: boolean }> {
  let data: any;

  if (_bridgeRequest) {
    const res = await _bridgeRequest(`/pages/sosmed/user/${userId}/follow`, {
      method: 'POST',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest',
        Accept: 'application/json',
      },
    });
    data = res.data || { success: res.ok };
  } else {
    const response = await layananFstApi.post(
      `/pages/sosmed/user/${userId}/follow`,
      {},
      {
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          Accept: 'application/json',
        },
      }
    );
    data = response.data;
  }

  _feedCache.forEach(entry => {
    entry.data.recommendedUsers = entry.data.recommendedUsers.map(u => {
      if (u.id === userId && data.is_following !== undefined) {
        return { ...u, is_following: !!data.is_following };
      }
      return u;
    });
  });

  _userProfileCache.forEach(entry => {
    if (entry.data.id === userId && data.is_following !== undefined) {
      entry.data.isFollowing = !!data.is_following;
      entry.data.followersCount = Math.max(0, entry.data.followersCount + (data.is_following ? 1 : -1));
    }
  });

  return data;
}

export async function searchSosmedUsers(query: string): Promise<SosmedSearchUser[]> {
  if (_bridgeRequest) {
    const res = await _bridgeRequest(`/pages/sosmed/users/search?q=${encodeURIComponent(query)}`, {
      headers: { Accept: 'application/json' },
    });
    return res.data?.users || [];
  }

  const response = await layananFstApi.get(
    `/pages/sosmed/users/search?q=${encodeURIComponent(query)}`,
    {
      headers: {
        Accept: 'application/json',
      },
    }
  );
  return response.data?.users || [];
}

export async function createSosmedPost(params: {
  content: string;
  visibility?: 'public' | 'internal';
  csrfToken: string;
  mediaFiles?: Array<{ uri: string; name: string; type: string }>;
}): Promise<boolean> {
  const { content, visibility = 'public', csrfToken, mediaFiles } = params;

  if (mediaFiles && mediaFiles.length > 0) {
    if (_bridgeUpload) {
      const filesWithBase64 = await Promise.all(
        mediaFiles.map(async file => {
          const base64 = await FileSystem.readAsStringAsync(file.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          return {
            name: file.name,
            type: file.type || 'image/jpeg',
            base64,
          };
        })
      );

      await _bridgeUpload({
        content,
        visibility,
        csrfToken,
        files: filesWithBase64,
      });
    } else {
      const formData = new FormData();
      formData.append('_token', csrfToken);
      formData.append('content', content);
      formData.append('visibility', visibility);
      mediaFiles.forEach(file => {
        formData.append('media[]', {
          uri: file.uri,
          name: file.name,
          type: file.type || 'image/jpeg',
        } as any);
      });

      await layananFstApi.post('/pages/sosmed/post', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-CSRF-TOKEN': csrfToken,
        },
      });
    }
  } else {
    const payload = new URLSearchParams();
    payload.append('_token', csrfToken);
    payload.append('content', content);
    payload.append('visibility', visibility);

    if (_bridgeRequest) {
      await _bridgeRequest('/pages/sosmed/post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-CSRF-TOKEN': csrfToken,
        },
        body: payload.toString(),
      });
    } else {
      await layananFstApi.post('/pages/sosmed/post', payload.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-CSRF-TOKEN': csrfToken,
        },
      });
    }
  }

  // Setelah posting baru, hapus cache feed agar memuat data teranyar
  invalidateFeedCache();

  return true;
}

export async function createSosmedReply(params: {
  parentId: number;
  content: string;
  csrfToken: string;
  postCode?: string;
}): Promise<boolean> {
  const { parentId, content, csrfToken, postCode } = params;
  const payload = new URLSearchParams();
  payload.append('_token', csrfToken);
  payload.append('parent_id', String(parentId));
  payload.append('content', content);

  if (_bridgeRequest) {
    await _bridgeRequest('/pages/sosmed/post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-CSRF-TOKEN': csrfToken,
      },
      body: payload.toString(),
    });
  } else {
    await layananFstApi.post('/pages/sosmed/post', payload.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-CSRF-TOKEN': csrfToken,
      },
    });
  }

  // Hapus cache detail utasan yang dibalas
  if (postCode) {
    invalidatePostDetailCache(postCode);
  } else {
    _postDetailCache.clear();
  }

  return true;
}

export async function deleteSosmedPost(deleteUrl: string, csrfToken: string): Promise<boolean> {
  if (_bridgeRequest) {
    const res = await _bridgeRequest(deleteUrl, {
      method: 'DELETE',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest',
        Accept: 'application/json',
      },
    });
    invalidateSosmedCache();
    return res.data?.success ?? res.ok;
  }

  const response = await layananFstApi.delete(deleteUrl, {
    headers: {
      'X-CSRF-TOKEN': csrfToken,
      'X-Requested-With': 'XMLHttpRequest',
      Accept: 'application/json',
    },
  });

  invalidateSosmedCache();
  return response.data?.success ?? true;
}

export async function deleteSosmedReply(
  deleteUrl: string,
  csrfToken: string,
  postCode?: string
): Promise<boolean> {
  if (_bridgeRequest) {
    const res = await _bridgeRequest(deleteUrl, {
      method: 'DELETE',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest',
        Accept: 'application/json',
      },
    });
    if (postCode) {
      invalidatePostDetailCache(postCode);
    } else {
      _postDetailCache.clear();
    }
    return res.data?.success ?? res.ok;
  }

  const response = await layananFstApi.delete(deleteUrl, {
    headers: {
      'X-CSRF-TOKEN': csrfToken,
      'X-Requested-With': 'XMLHttpRequest',
      Accept: 'application/json',
    },
  });

  if (postCode) {
    invalidatePostDetailCache(postCode);
  } else {
    _postDetailCache.clear();
  }

  return response.data?.success ?? true;
}
