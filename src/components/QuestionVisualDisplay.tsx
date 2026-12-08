import React from 'react';
import { sanitizeSvgMarkup } from '../utils/imageHelpers';

interface QuestionVisualDisplayProps {
  questionNumber: number;
  gambarUrl?: string;
  kodeSvg?: string;
  jenisGambar?: 'ai' | 'svg' | 'manual' | 'matplotlib';
  gambarKeterangan?: string;
  className?: string;
}

export const QuestionVisualDisplay: React.FC<QuestionVisualDisplayProps> = ({
  questionNumber,
  gambarUrl,
  kodeSvg,
  jenisGambar,
  gambarKeterangan,
  className = '',
}) => {
  const cleanSvg =
    kodeSvg && (jenisGambar === 'svg' || !gambarUrl)
      ? sanitizeSvgMarkup(kodeSvg)
      : '';

  if (!cleanSvg && !gambarUrl) {
    return null;
  }

  return (
    <div
      className={`my-2.5 max-w-md rounded-2xl border border-slate-200/80 bg-white p-3 print:rounded-none print:border-slate-300 ${className}`}
    >
      {cleanSvg ? (
        <div
          className="flex justify-center overflow-x-auto [&_svg]:max-h-56 [&_svg]:w-auto [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: cleanSvg }}
        />
      ) : (
        <img
          src={gambarUrl}
          alt={gambarKeterangan || `Gambar soal ${questionNumber}`}
          className="mx-auto max-h-56 w-auto max-w-full rounded-xl object-contain"
        />
      )}
      {gambarKeterangan && (
        <p className="mt-1.5 text-center text-xs italic text-slate-500">
          {gambarKeterangan}
        </p>
      )}
    </div>
  );
};
