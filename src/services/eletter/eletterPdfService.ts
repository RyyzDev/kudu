import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform, Alert } from 'react-native';
import { eletterApi } from './eletterApi';
import { ELETTER_URL } from './eletterAuthService';

export interface DownloadedPdfResult {
  localUri: string;
  base64: string;
  filename: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  const chunkSize = 8192;
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, len));
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}

function extractFilename(contentDisposition?: string, fallback: string = 'surat.pdf'): string {
  if (!contentDisposition) return fallback;
  const filenameMatch = contentDisposition.match(/filename\*?=['"]?(?:UTF-\d['"]*)?([^;\r\n"']*)['"]?/i);
  if (filenameMatch && filenameMatch[1]) {
    const raw = decodeURIComponent(filenameMatch[1].trim());
    const sanitized = raw.replace(/[^a-zA-Z0-9._-]/g, '_');
    return sanitized.endsWith('.pdf') ? sanitized : `${sanitized}.pdf`;
  }
  return fallback;
}

export async function fetchELetterPdf(
  printUrl: string,
  fallbackFilename: string
): Promise<DownloadedPdfResult> {
  const targetUrl = printUrl.startsWith('http')
    ? printUrl
    : `${ELETTER_URL}${printUrl.startsWith('/') ? '' : '/'}${printUrl}`;

  const response = await eletterApi.get(targetUrl, {
    responseType: 'arraybuffer',
  });

  const rawContentType = response.headers['content-type'];
  const contentType = (typeof rawContentType === 'string' ? rawContentType : '').toLowerCase();
  if (contentType.includes('text/html')) {
    const text = new TextDecoder().decode(response.data);
    if (text.includes('id="loginform"') || text.includes('name="username"')) {
      throw new Error('Sesi E-Letter berakhir. Silakan login kembali.');
    }
  }

  const rawDisposition = response.headers['content-disposition'];
  const filename = extractFilename(
    typeof rawDisposition === 'string' ? rawDisposition : undefined,
    fallbackFilename
  );
  const base64 = arrayBufferToBase64(response.data);

  const cacheDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  const localUri = `${cacheDir}${filename}`;

  await FileSystem.writeAsStringAsync(localUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return { localUri, base64, filename };
}

export async function savePdfToDownloads(localUri: string, filename: string): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert('Izin Dibatalkan', 'Penyimpanan surat ke folder dibatalkan.');
        return false;
      }

      const base64Data = await FileSystem.readAsStringAsync(localUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const targetFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
        permissions.directoryUri,
        filename,
        'application/pdf'
      );

      await FileSystem.writeAsStringAsync(targetFileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      Alert.alert('Sukses', `Surat berhasil disimpan ke ${filename}`);
      return true;
    } else {
      // iOS / Web: Buka sharing sheet dengan opsi Save to Files
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(localUri, {
          UTI: 'com.adobe.pdf',
          mimeType: 'application/pdf',
          dialogTitle: `Simpan ${filename}`,
        });
        return true;
      } else {
        Alert.alert('Peringatan', 'Fitur penyimpanan tidak tersedia di perangkat ini.');
        return false;
      }
    }
  } catch (error: any) {
    Alert.alert('Gagal Menyimpan', error.message || 'Terjadi kesalahan saat menyimpan dokumen.');
    return false;
  }
}

export async function sharePdfFile(localUri: string, filename: string): Promise<void> {
  try {
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      Alert.alert('Peringatan', 'Fitur berbagi tidak didukung di perangkat ini.');
      return;
    }

    await Sharing.shareAsync(localUri, {
      UTI: 'com.adobe.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `Bagikan ${filename}`,
    });
  } catch (error: any) {
    Alert.alert('Gagal Membagikan', error.message || 'Terjadi kesalahan saat membagikan surat.');
  }
}
