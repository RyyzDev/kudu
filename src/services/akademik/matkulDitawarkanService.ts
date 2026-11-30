import { academicApi } from './academicApi';
import { HTTP_CONFIG } from './httpConfig';
import {
  parseMatkulDitawarkanHtml,
  parseDetailKelasHtml,
  MatkulDitawarkanResult,
  KelasDetailResult,
} from './matkulDitawarkanParser';
import { fetchWithAcademicCache } from './academicCache';

export type {
  ProdiOption,
  MatkulDitawarkanItem,
  PaketSemesterGroup,
  MatkulDitawarkanResult,
  KelasDetailResult,
} from './matkulDitawarkanParser';

export const MATKUL_DITAWARKAN_URL = `${HTTP_CONFIG.AKADEMIK_ORIGIN_URL}/index.php?pModule=0dWjo6almcqQmdGapaeW1w==&pSub=0dWjo6almcqQmdGapaeW15islaGXqtXHqQ==&pAct=18yZqg==`;

function assertValidSession(data: unknown) {
  if (
    typeof data === 'string' &&
    (data.includes('kc-form-login') || data.includes('Anda tidak diijinkan'))
  ) {
    throw new Error('SESSION_EXPIRED_AFTER_RETRY');
  }
}

export async function getMatkulDitawarkan(
  prodiId?: string,
  forceRefresh: boolean = false
): Promise<MatkulDitawarkanResult> {
  const cacheKey = prodiId
    ? `akademik_matkul_ditawarkan_${prodiId}`
    : 'akademik_matkul_ditawarkan_default';

  return fetchWithAcademicCache(
    cacheKey,
    async () => {
      const res = prodiId
        ? await academicApi.post(
            MATKUL_DITAWARKAN_URL,
            new URLSearchParams({ prodi: prodiId }).toString(),
            {
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Referer: MATKUL_DITAWARKAN_URL,
              },
            }
          )
        : await academicApi.get(MATKUL_DITAWARKAN_URL);

      assertValidSession(res.data);
      return parseMatkulDitawarkanHtml(res.data);
    },
    { forceRefresh }
  );
}

export async function getDetailKelasMatkul(
  detailUrl: string,
  forceRefresh: boolean = false
): Promise<KelasDetailResult> {
  const cacheKey = `akademik_matkul_kelas_${detailUrl}`;

  return fetchWithAcademicCache(
    cacheKey,
    async () => {
      const res = await academicApi.get(detailUrl, {
        headers: { Referer: MATKUL_DITAWARKAN_URL },
      });

      assertValidSession(res.data);
      return parseDetailKelasHtml(res.data);
    },
    { forceRefresh }
  );
}
