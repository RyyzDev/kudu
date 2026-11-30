import * as cheerio from 'cheerio';
import { HTTP_CONFIG } from './httpConfig';

export interface ProdiOption {
  value: string;
  label: string;
  selected: boolean;
}

export interface MatkulDitawarkanItem {
  no: number;
  kode: string;
  matakuliah: string;
  dosen: string;
  kelas: string;
  detailUrl: string | null;
  sifat: string; // 'W' | 'P'
  sks: number;
  kuota: number;
}

export interface PaketSemesterGroup {
  semesterKey: string;
  label: string;
  items: MatkulDitawarkanItem[];
}

export interface MatkulDitawarkanResult {
  semesterAktif: string;
  prodiOptions: ProdiOption[];
  selectedProdiId: string;
  selectedProdiLabel: string;
  packages: PaketSemesterGroup[];
  totalClasses: number;
}

export interface KelasDetailResult {
  heading: string;
  infoRows: Array<{ label: string; value: string }>;
  tables: Array<{ headers: string[]; rows: string[][] }>;
}

function cleanText(raw: string): string {
  return raw
    .replace(/â€™/g, '’')
    .replace(/â€œ/g, '“')
    .replace(/â€/g, '”')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeUrl(href?: string): string | null {
  if (!href) return null;
  const unescaped = href.replace(/&amp;/g, '&').trim();
  if (!unescaped || unescaped.startsWith('#')) return null;
  if (unescaped.startsWith('http')) return unescaped;
  return `${HTTP_CONFIG.AKADEMIK_ORIGIN_URL}/${unescaped.replace(/^\//, '')}`;
}

export function parseMatkulDitawarkanHtml(html: string): MatkulDitawarkanResult {
  const $ = cheerio.load(html);

  const semesterAktif = cleanText($('.col-padded h5').first().text() || $('h5').first().text());

  const prodiOptions: ProdiOption[] = [];
  let selectedProdiId = '';
  let selectedProdiLabel = '';

  $('select[name="prodi"] option').each((_, el) => {
    const value = ($(el).attr('value') || '').trim();
    const label = cleanText($(el).text());
    const selected = $(el).attr('selected') !== undefined;
    if (value && label) {
      prodiOptions.push({ value, label, selected });
      if (selected) {
        selectedProdiId = value;
        selectedProdiLabel = label;
      }
    }
  });

  if (!selectedProdiId && prodiOptions.length > 0) {
    selectedProdiId = prodiOptions[0].value;
    selectedProdiLabel = prodiOptions[0].label;
  }

  const packages: PaketSemesterGroup[] = [];
  let totalClasses = 0;

  $('a[id^="showingMatkul_"]').each((_, anchor) => {
    const idAttr = $(anchor).attr('id') || '';
    const semesterKey = idAttr.replace('showingMatkul_', '').trim();
    if (!semesterKey) return;

    const label = cleanText($(anchor).text()) || `Paket Semester ${semesterKey}`;
    const container = $(`#semester_${semesterKey}`);
    const items: MatkulDitawarkanItem[] = [];

    container.find('table tr').each((__, row) => {
      const cols = $(row).find('td');
      if (cols.length < 8) return;

      const no = parseInt(cleanText($(cols[0]).text()), 10);
      if (isNaN(no)) return;

      const kelasAnchor = $(cols[4]).find('a').first();
      const kelas = cleanText(kelasAnchor.text() || $(cols[4]).text());
      const detailUrl = normalizeUrl(kelasAnchor.attr('href'));

      items.push({
        no,
        kode: cleanText($(cols[1]).text()),
        matakuliah: cleanText($(cols[2]).text()),
        dosen: cleanText($(cols[3]).text()),
        kelas,
        detailUrl,
        sifat: cleanText($(cols[5]).text()).toUpperCase(),
        sks: parseInt(cleanText($(cols[6]).text()), 10) || 0,
        kuota: parseInt(cleanText($(cols[7]).text()), 10) || 0,
      });
    });

    totalClasses += items.length;
    packages.push({ semesterKey, label, items });
  });

  return {
    semesterAktif,
    prodiOptions,
    selectedProdiId,
    selectedProdiLabel,
    packages,
    totalClasses,
  };
}

export function parseDetailKelasHtml(html: string): KelasDetailResult {
  const $ = cheerio.load(html);
  const heading =
    cleanText($('.col-padded h4.page-header').first().text()) ||
    cleanText($('h4').first().text()) ||
    'Detail Kelas';

  const infoRows: Array<{ label: string; value: string }> = [];
  const tables: Array<{ headers: string[]; rows: string[][] }> = [];

  $('.col-padded table, #k-body table').each((_, table) => {
    const $table = $(table);
    const hasStripped = $table.hasClass('table-stripped') || $table.hasClass('table-striped');
    const trs = $table.find('tr');
    if (trs.length === 0) return;

    // Check if this is a key-value info table (each row has 1 th + 1 td)
    let isKeyValue = !hasStripped;
    const kvCandidate: Array<{ label: string; value: string }> = [];

    trs.each((__, tr) => {
      const ths = $(tr).find('th');
      const tds = $(tr).find('td');
      if (ths.length === 1 && tds.length === 1) {
        const label = cleanText(ths.text()).replace(/:$/, '');
        const value = cleanText(tds.text()).replace(/^:\s*/, '');
        if (label) kvCandidate.push({ label, value });
      } else if (ths.length > 1 || tds.length > 2) {
        isKeyValue = false;
      }
    });

    if (isKeyValue && kvCandidate.length > 0) {
      infoRows.push(...kvCandidate);
      return;
    }

    // Otherwise parse as data table (e.g. jadwal / aturan kelas)
    const headers: string[] = [];
    const rows: string[][] = [];

    trs.each((__, tr) => {
      const ths = $(tr).find('th');
      const tds = $(tr).find('td');
      if (ths.length > 0 && headers.length === 0) {
        ths.each((___, th) => {
          headers.push(cleanText($(th).text()));
        });
      } else if (tds.length > 0) {
        const rowCells: string[] = [];
        tds.each((___, td) => {
          rowCells.push(cleanText($(td).text()));
        });
        if (rowCells.some(Boolean)) rows.push(rowCells);
      }
    });

    if (rows.length > 0) {
      tables.push({ headers, rows });
    }
  });

  return { heading, infoRows, tables };
}
