import cheerio from 'cheerio';
import * as FileSystem from 'expo-file-system/legacy';
import { layananFstApi } from './layananFstApi';
import { fetchLayananFstHtml, fetchLayananFstBinary } from './layananFstSosmedService';
import { DownloadedPdfResult } from '../eletter/eletterPdfService';
import {
  DocumentFilter,
  DocumentListItem,
  DocumentListResult,
  DocumentDetail,
  DocumentDetailSigner,
  DocumentVersion,
  DocumentAuditEntry,
  DocumentCreatePageData,
  DocumentCreateFormData,
  DocumentCountersignData,
  DocumentSignerOption,
  DocumentStampType,
} from './layananFstDocumentTypes';

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

interface CacheEntry<T> {
  data: T;
  cachedAt: number;
}

let _documentListCache: CacheEntry<DocumentListResult> | null = null;
const _documentDetailCache = new Map<string, CacheEntry<DocumentDetail>>();

export function invalidateDocumentCache(): void {
  _documentListCache = null;
  _documentDetailCache.clear();
}

/**
 * Fetch list of documents with filter counts
 */
export async function fetchDocumentList(forceRefresh?: boolean): Promise<DocumentListResult> {
  if (!forceRefresh && _documentListCache) {
    if (Date.now() - _documentListCache.cachedAt < CACHE_TTL_MS) {
      return _documentListCache.data;
    }
  }

  const html = await fetchLayananFstHtml('/document-integrity');
  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  // Parse filter counts
  const filterCounts: Record<DocumentFilter, number> = {
    all: 0,
    need_my_sign: 0,
    unsigned: 0,
    complete: 0,
  };

  $('[data-filter]').each((_, el) => {
    const filterKey = $(el).attr('data-filter') as DocumentFilter;
    const text = $(el).text();
    const countMatch = text.match(/\((\d+)\)/);
    if (filterKey && filterCounts[filterKey] !== undefined) {
      filterCounts[filterKey] = countMatch ? parseInt(countMatch[1], 10) : 0;
    }
  });

  // Parse table rows
  const documents: DocumentListItem[] = [];

  $('table tbody tr').each((_, tr) => {
    const $tr = $(tr);
    const $tds = $tr.find('td');
    if ($tds.length < 5) return; // skip empty or "Tidak ada data"

    const titleEl = $tds.eq(0).find('strong, a').first();
    const title = titleEl.text().trim() || $tds.eq(0).text().trim();

    const uploaderName = $tds.eq(1).text().trim();

    // Signers list
    const signers: { name: string; signed: boolean }[] = [];
    $tds.eq(2).find('li, .badge').each((_, sEl) => {
      const sText = $(sEl).text().trim();
      const isSigned = $(sEl).hasClass('badge-success') || $(sEl).find('.fa-check').length > 0 || sText.toLowerCase().includes('sudah');
      if (sText) {
        signers.push({ name: sText.replace(/[✓✔]/g, '').trim(), signed: isSigned });
      }
    });

    // Status badge
    const statusBadge = $tds.eq(3).find('.badge, span').first();
    const statusLabel = statusBadge.text().trim() || $tds.eq(3).text().trim();
    let statusType: 'complete' | 'unsigned' | 'rejected' = 'unsigned';
    const statusBadgeClass = statusBadge.attr('class') || '';
    if (statusBadgeClass.includes('badge-success') || statusLabel.toLowerCase().includes('lengkap')) {
      statusType = 'complete';
    } else if (statusBadgeClass.includes('badge-danger') || statusLabel.toLowerCase().includes('tolak')) {
      statusType = 'rejected';
    }

    // Created date
    const createdAt = $tds.eq(4).text().trim();

    // Detail action link & UUID
    let uuid = '';
    let detailUrl = '';
    const detailLink = $tr.find('a[href*="/document-integrity/"]').first().attr('href') || '';
    if (detailLink) {
      detailUrl = detailLink;
      const match = detailLink.match(/\/document-integrity\/([a-zA-Z0-9-]+)/);
      if (match && match[1] && match[1] !== 'create' && match[1] !== 'verify') {
        uuid = match[1];
      }
    }

    // Determine filter category from data attributes or status
    let filterCategory: DocumentFilter = 'all';
    const rowFilterAttr = $tr.attr('data-filter') || $tr.attr('data-category');
    if (rowFilterAttr && ['all', 'need_my_sign', 'unsigned', 'complete'].includes(rowFilterAttr)) {
      filterCategory = rowFilterAttr as DocumentFilter;
    } else if (statusType === 'complete') {
      filterCategory = 'complete';
    } else {
      filterCategory = 'unsigned';
    }

    if (title && (uuid || detailUrl)) {
      documents.push({
        uuid: uuid || `doc-${documents.length}`,
        title,
        uploaderName,
        signers,
        statusLabel,
        statusType,
        createdAt,
        detailUrl,
        filterCategory,
      });
    }
  });

  const result: DocumentListResult = {
    documents,
    filterCounts,
    csrfToken,
  };

  _documentListCache = { data: result, cachedAt: Date.now() };
  return result;
}

/**
 * Fetch detail of a document by UUID
 */
export async function fetchDocumentDetail(uuid: string, forceRefresh?: boolean): Promise<DocumentDetail> {
  if (!forceRefresh) {
    const cached = _documentDetailCache.get(uuid);
    if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const html = await fetchLayananFstHtml(`/document-integrity/${uuid}`);
  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  const title = $('h1').first().text().trim() || $('title').text().trim() || 'Detail Dokumen';

  // Card 1: Ringkasan — uses .di-summary-label / .di-summary-value pairs
  let originalFileName = '';
  let activeVersion = 1;
  let status = 'ACTIVE';
  let publicId = uuid;
  let verificationToken = '';

  $('.di-summary-item').each((_, el) => {
    const label = $(el).find('.di-summary-label').text().trim().toLowerCase();
    const value = $(el).find('.di-summary-value').text().trim();
    const codeValue = $(el).find('code').text().trim();

    if (label.includes('file asli') || label.includes('nama file')) {
      originalFileName = value || codeValue;
    } else if (label.includes('versi aktif')) {
      const vMatch = (value || codeValue).match(/\d+/);
      if (vMatch) activeVersion = parseInt(vMatch[0], 10);
    } else if (label.includes('status')) {
      const badge = $(el).find('.badge').text().trim();
      status = badge || value || 'ACTIVE';
    } else if (label.includes('public id')) {
      publicId = codeValue || value || uuid;
    } else if (label.includes('token')) {
      verificationToken = codeValue || value;
    }
  });

  // Card 2: Pihak Terkait & Status TTE
  const signers: DocumentDetailSigner[] = [];
  // Cari tabel pihak terkait
  $('table').each((_, table) => {
    const headerText = $(table).find('th').text().toLowerCase();
    if (headerText.includes('peran') || headerText.includes('pihak') || headerText.includes('penerima')) {
      $(table).find('tbody tr').each((__, tr) => {
        const tds = $(tr).find('td');
        if (tds.length >= 4) {
          const name = tds.eq(0).text().trim();
          const email = tds.eq(1).text().trim();
          const role = tds.eq(2).text().trim();
          const statusText = tds.eq(3).text().trim();
          const isSigned = statusText.toLowerCase().includes('sudah') || tds.eq(3).find('.badge-success').length > 0;
          
          let shareId: number | undefined;
          const revokeForm = $(tr).find('form[action*="revoke"], form[action*="share"]');
          const shareAction = revokeForm.attr('action') || '';
          const matchShare = shareAction.match(/\/(\d+)$/);
          if (matchShare) shareId = parseInt(matchShare[1], 10);

          if (name) {
            signers.push({
              name,
              email,
              role,
              status: statusText,
              signed: isSigned,
              shareId,
            });
          }
        }
      });
    }
  });

  // Card 3: History Versi
  const versions: DocumentVersion[] = [];
  $('table').each((_, table) => {
    const headerText = $(table).find('th').text().toLowerCase();
    if (headerText.includes('versi') && headerText.includes('hash')) {
      $(table).find('tbody tr').each((__, tr) => {
        const tds = $(tr).find('td');
        if (tds.length >= 4) {
          const verText = tds.eq(0).text().trim();
          const vNum = parseInt(verText.replace(/\D/g, ''), 10) || 1;
          const action = tds.eq(1).text().trim();
          const fileSize = tds.eq(2).text().trim();
          const hash = tds.eq(3).find('code').text().trim() || tds.eq(3).text().trim();
          const prevHash = tds.eq(4)?.find('code')?.text()?.trim() || undefined;
          const downloadLink = $(tr).find('a[href*="/download"]').attr('href') || `/document-integrity/${uuid}/download/${vNum}`;

          versions.push({
            version: vNum,
            action,
            fileSize,
            hash,
            previousHash: prevHash || undefined,
            downloadUrl: downloadLink,
          });
        }
      });
    }
  });

  // Card 4: Audit Trail
  const auditTrail: DocumentAuditEntry[] = [];
  $('table').each((_, table) => {
    const headerText = $(table).find('th').text().toLowerCase();
    if (headerText.includes('waktu') || headerText.includes('aktivitas') || headerText.includes('aktor')) {
      $(table).find('tbody tr').each((__, tr) => {
        const tds = $(tr).find('td');
        if (tds.length >= 4) {
          const timestamp = tds.eq(0).text().trim();
          const event = tds.eq(1).text().trim();
          const actor = tds.eq(2).text().trim();
          const newHash = tds.eq(3).find('code').text().trim() || tds.eq(3).text().trim();

          if (timestamp && event) {
            auditTrail.push({
              timestamp,
              event,
              actor,
              newHash,
            });
          }
        }
      });
    }
  });

  // Check action buttons
  const countersignLink = $('a[href*="countersign"]').first().attr('href') || '';
  const canCountersign = !!countersignLink;
  const downloadLink = $('a[href*="/download"]').first().attr('href') || undefined;

  const result: DocumentDetail = {
    uuid,
    title,
    originalFileName: originalFileName || `${uuid}.pdf`,
    activeVersion: activeVersion || 1,
    status: status || 'ACTIVE',
    publicId,
    verificationToken,
    csrfToken,
    signers,
    versions,
    auditTrail,
    canCountersign,
    countersignUrl: countersignLink || undefined,
    downloadUrl: downloadLink,
  };

  console.log(`[DocumentService] fetchDocumentDetail parsed OK: uuid=${uuid}, title=${title}, status=${result.status}, signers=${signers.length}, versions=${versions.length}`);

  _documentDetailCache.set(uuid, { data: result, cachedAt: Date.now() });
  return result;
}

/**
 * Fetch create page data (signer options & user ttd url)
 */
export async function fetchDocumentCreatePage(): Promise<DocumentCreatePageData> {
  const html = await fetchLayananFstHtml('/document-integrity/create');
  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  // Signer options from #targetSignerSelect or select[name="target_signer_user_ids[]"]
  const signerOptions: DocumentSignerOption[] = [];
  $('#targetSignerSelect option, select[name*="signer"] option').each((_, el) => {
    const val = $(el).attr('value');
    const label = $(el).text().trim();
    if (val && !isNaN(Number(val)) && Number(val) > 0) {
      signerOptions.push({
        id: Number(val),
        label: label || `User ${val}`,
      });
    }
  });

  // User TTD image URL
  let userTtdUrl = '';
  const scriptText = $('script').text();
  const ttdMatch = scriptText.match(/\/image\/ttd_[a-zA-Z0-9_-]+\.png/);
  if (ttdMatch) {
    userTtdUrl = `https://layanan-fst.uinjakarta.id${ttdMatch[0]}`;
  } else {
    // Check img tag with ttd
    const imgTtd = $('img[src*="ttd_"]').first().attr('src') || '';
    if (imgTtd) {
      userTtdUrl = imgTtd.startsWith('http') ? imgTtd : `https://layanan-fst.uinjakarta.id${imgTtd}`;
    }
  }

  return {
    csrfToken,
    signerOptions,
    userTtdUrl,
  };
}

/**
 * Fetch countersign page data
 */
export async function fetchCountersignPage(uuid: string): Promise<DocumentCountersignData> {
  const html = await fetchLayananFstHtml(`/document-integrity/${uuid}/countersign`);
  const $ = cheerio.load(html);

  const rawToken =
    $('meta[name="csrf-token"]').attr('content') ||
    $('input[name="_token"]').val() ||
    '';
  const csrfToken = Array.isArray(rawToken) ? rawToken[0] || '' : String(rawToken);

  const title = $('h4, h5, .card-title').first().text().trim() || 'Countersign Dokumen';

  // PDF URL from [data-pdf-url]
  let pdfUrl = $('.document-placement-card, [data-pdf-url]').first().attr('data-pdf-url') || '';
  if (!pdfUrl) {
    const iframeSrc = $('iframe[src*="pdf"], iframe[src*="document"]').first().attr('src') || '';
    if (iframeSrc) pdfUrl = iframeSrc;
  }
  if (pdfUrl && !pdfUrl.startsWith('http')) {
    pdfUrl = `https://layanan-fst.uinjakarta.id${pdfUrl}`;
  }

  // User signature URL
  let userTtdUrl = '';
  const scriptText = $('script').text();
  const ttdMatch = scriptText.match(/\/image\/ttd_[a-zA-Z0-9_-]+\.png/);
  if (ttdMatch) {
    userTtdUrl = `https://layanan-fst.uinjakarta.id${ttdMatch[0]}`;
  }

  const formAction = $('form[action*="countersign"]').first().attr('action') || `/document-integrity/${uuid}/countersign`;

  return {
    uuid,
    title,
    pdfUrl,
    csrfToken,
    userTtdUrl,
    formAction,
  };
}

/**
 * Submit Create Document (Direct or Request flow)
 */
export async function submitDocumentCreate(
  data: DocumentCreateFormData,
  csrfToken: string
): Promise<boolean> {
  const formData = new FormData();
  formData.append('_token', csrfToken);
  formData.append('title', data.title);
  formData.append('flow_type', data.flowType);

  if (data.pdfUri) {
    formData.append('pdf', {
      uri: data.pdfUri,
      name: data.pdfName || 'document.pdf',
      type: 'application/pdf',
    } as any);
  }

  if (data.flowType === 'request' && data.targetSignerUserIds?.length) {
    data.targetSignerUserIds.forEach(id => {
      formData.append('target_signer_user_ids[]', String(id));
    });
  }

  if (data.flowType === 'direct') {
    formData.append('stamp_type', data.stampType || 'both');
    formData.append('signature_width', String(data.signatureWidth || 35));

    if (data.placements) {
      formData.append('placements_json', JSON.stringify(data.placements));

      // Ambil halaman pertama yang ada placement untuk backward compatibility
      const firstPage = Object.keys(data.placements)[0];
      if (firstPage) {
        const p = data.placements[Number(firstPage)];
        formData.append('page_number', firstPage);
        formData.append('position_x', String(Math.round(p.x)));
        formData.append('position_y', String(Math.round(p.y)));
      }
    }
  }

  await layananFstApi.post('/document-integrity', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'X-CSRF-TOKEN': csrfToken,
    },
  });

  invalidateDocumentCache();
  return true;
}

/**
 * Submit Countersign on existing document
 */
export async function submitCountersign(
  uuid: string,
  params: {
    stampType?: DocumentStampType;
    signatureWidth?: number;
    placements?: Record<number, { x: number; y: number }>;
  },
  csrfToken: string
): Promise<boolean> {
  const formData = new FormData();
  formData.append('_token', csrfToken);
  formData.append('stamp_type', params.stampType || 'both');
  formData.append('signature_width', String(params.signatureWidth || 35));

  if (params.placements) {
    formData.append('placements_json', JSON.stringify(params.placements));

    const firstPage = Object.keys(params.placements)[0];
    if (firstPage) {
      const p = params.placements[Number(firstPage)];
      formData.append('page_number', firstPage);
      formData.append('position_x', String(Math.round(p.x)));
      formData.append('position_y', String(Math.round(p.y)));
    }
  }

  await layananFstApi.post(`/document-integrity/${uuid}/countersign`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'X-CSRF-TOKEN': csrfToken,
    },
  });

  invalidateDocumentCache();
  return true;
}

/**
 * Submit Reject Document
 */
export async function submitRejectDocument(
  uuid: string,
  csrfToken: string,
  reason?: string
): Promise<boolean> {
  const formData = new FormData();
  formData.append('_token', csrfToken);
  if (reason) formData.append('reason', reason);

  await layananFstApi.post(`/document-integrity/${uuid}/reject`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'X-CSRF-TOKEN': csrfToken,
    },
  });

  invalidateDocumentCache();
  return true;
}

/**
 * Submit Verify PDF File
 */
export async function submitVerifyPdf(
  pdfUri: string,
  pdfName: string,
  csrfToken: string
): Promise<{ valid: boolean; message: string; title?: string; hash?: string }> {
  const formData = new FormData();
  formData.append('_token', csrfToken);
  formData.append('pdf', {
    uri: pdfUri,
    name: pdfName || 'verify.pdf',
    type: 'application/pdf',
  } as any);

  const res = await layananFstApi.post('/document-integrity/verify', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'X-CSRF-TOKEN': csrfToken,
    },
  });

  const html = typeof res.data === 'string' ? res.data : '';
  const $ = cheerio.load(html);

  const isSuccess = $('.alert-success, .badge-success').length > 0 || html.includes('Valid') || html.includes('Terverifikasi');
  const alertMsg = $('.alert').first().text().trim() || (isSuccess ? 'Dokumen PDF Asli & Terverifikasi.' : 'Dokumen tidak cocok atau tidak terdaftar.');
  const hashText = $('code').first().text().trim() || undefined;

  return {
    valid: isSuccess,
    message: alertMsg,
    hash: hashText,
  };
}

/**
 * Client-side filter signer options by query
 */
export function searchSignerOptions(
  query: string,
  allOptions: DocumentSignerOption[]
): DocumentSignerOption[] {
  if (!query || !query.trim()) return allOptions.slice(0, 50);
  const q = query.toLowerCase().trim();
  return allOptions.filter(opt => opt.label.toLowerCase().includes(q)).slice(0, 50);
}

/**
 * Get document download URL
 */
export function getDocumentDownloadUrl(uuid: string, version?: number): string {
  if (version) {
    return `https://layanan-fst.uinjakarta.id/document-integrity/${uuid}/download/${version}`;
  }
  return `https://layanan-fst.uinjakarta.id/document-integrity/${uuid}/download`;
}

function extractPdfFilename(contentDisposition?: string, fallback: string = 'dokumen.pdf'): string {
  const safeFallback = fallback.replace(/[^a-zA-Z0-9._-]/g, '_');
  const finalFallback = safeFallback.endsWith('.pdf') ? safeFallback : `${safeFallback}.pdf`;
  if (!contentDisposition) return finalFallback;
  const match = contentDisposition.match(/filename\*?=['"]?(?:UTF-\d['"]*)?([^;\r\n"']*)['"]?/i);
  if (match && match[1]) {
    try {
      const raw = decodeURIComponent(match[1].trim());
      const sanitized = raw.replace(/[^a-zA-Z0-9._-]/g, '_');
      return sanitized.endsWith('.pdf') ? sanitized : `${sanitized}.pdf`;
    } catch {
      return finalFallback;
    }
  }
  return finalFallback;
}

export async function fetchDocumentPdf(
  downloadUrl: string,
  fallbackFilename: string
): Promise<DownloadedPdfResult> {
  const target = downloadUrl.startsWith('http')
    ? downloadUrl
    : downloadUrl.startsWith('/')
      ? downloadUrl
      : `/${downloadUrl}`;

  const res = await fetchLayananFstBinary(target);

  if (!res.ok) {
    throw new Error(`Gagal mengunduh dokumen (HTTP ${res.status}).`);
  }

  const ct = (res.contentType || '').toLowerCase();
  if (ct.includes('text/html')) {
    throw new Error('Server tidak mengembalikan file PDF yang valid.');
  }

  const base64 = (res.text || '').replace(/\s+/g, '');
  if (!base64) {
    throw new Error('File PDF kosong atau gagal dibaca.');
  }

  const filename = extractPdfFilename(res.contentDisposition, fallbackFilename);
  const cacheDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  const localUri = `${cacheDir}${filename}`;

  await FileSystem.writeAsStringAsync(localUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return { localUri, base64, filename };
}
