import React from 'react';
import { ELetterSurat } from '../../services/eletter/eletterService';
import { fetchELetterPdf } from '../../services/eletter/eletterPdfService';
import { PdfPreviewModal } from '../ui/PdfPreviewModal';

interface Props {
  visible: boolean;
  surat: ELetterSurat | null;
  onClose: () => void;
}

export function ELetterPdfModal({ visible, surat, onClose }: Props) {
  const printUrl = surat?.printUrl || null;

  return (
    <PdfPreviewModal
      visible={visible}
      requestKey={printUrl}
      title={surat?.jenisSurat || 'DOKUMEN SURAT'}
      subtitle={surat?.tanggal ? `TANGGAL: ${surat.tanggal}` : 'SURAT DIGITAL FST'}
      loadingText="Mengunduh PDF resmi langsung dari server E-Letter..."
      loadPdf={() => {
        if (!surat || !surat.printUrl) {
          return Promise.reject(new Error('Link surat tidak tersedia.'));
        }
        const fallback = `Surat_${surat.jenisSurat.replace(/[^a-zA-Z0-9]/g, '_')}_${surat.tanggal.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
        return fetchELetterPdf(surat.printUrl, fallback);
      }}
      onClose={onClose}
    />
  );
}
