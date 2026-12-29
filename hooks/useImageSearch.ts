import React, { useCallback, useRef, useState } from 'react';
import { analyzeSearchImage } from '@/lib/analyzeSearchImage';
import { rankProductsByImage } from '@/lib/rankProductsByImage';
import { productService, type Product } from '@/services/productService';

export const IMAGE_SEARCH_PREVIEW_KEY = 'storepilot.imageSearch.preview';
export const IMAGE_SEARCH_IDS_KEY = 'storepilot.imageSearch.ids';

export type ImageSearchResult = {
  query: string;
  previewDataUrl: string;
  matchedColorName?: string;
  topProductIds: string[];
  confidence: 'high' | 'medium' | 'low';
};

type Handlers = {
  onResult: (result: ImageSearchResult) => void;
};

function asProductList(data: Product[] | { products: Product[] }): Product[] {
  return Array.isArray(data) ? data : data.products || [];
}

export function useImageSearch({ onResult }: Handlers) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const clearError = useCallback(() => setError(null), []);

  const openPicker = useCallback(() => {
    setError(null);
    inputRef.current?.click();
  }, []);

  const processFile = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const analysis = await analyzeSearchImage(file);
      setPreview(analysis.previewDataUrl);

      let products: Product[] = [];
      try {
        const raw = await productService.getAll({ page: 1, pageSize: 100 });
        products = asProductList(raw);
      } catch {
        products = [];
      }

      const ranked = rankProductsByImage(products, analysis.colors, analysis.queryHints);
      const query =
        ranked.query || analysis.queryHints[0] || analysis.colors[0]?.name || '';

      if (!query) {
        throw new Error('Could not understand that photo. Try a clearer product shot.');
      }

      try {
        sessionStorage.setItem(IMAGE_SEARCH_PREVIEW_KEY, analysis.previewDataUrl);
        sessionStorage.setItem(IMAGE_SEARCH_IDS_KEY, JSON.stringify(ranked.topProductIds));
      } catch {
        /* private mode */
      }

      onResultRef.current({
        query,
        previewDataUrl: analysis.previewDataUrl,
        matchedColorName: ranked.matchedColorName,
        topProductIds: ranked.topProductIds,
        confidence: ranked.confidence,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Image search failed.');
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }, []);

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      void processFile(e.target.files?.[0]);
    },
    [processFile]
  );

  const fileInput = React.createElement('input', {
    ref: inputRef,
    type: 'file',
    accept: 'image/*',
    capture: 'environment',
    className: 'hidden',
    onChange: onInputChange,
    'aria-hidden': true,
    tabIndex: -1,
  });

  return {
    processing,
    error,
    preview,
    clearError,
    openPicker,
    fileInput,
  };
}
