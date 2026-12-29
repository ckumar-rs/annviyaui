import { useCallback, useState } from 'react';
import { imageService } from '@/services/imageService';
import { notificationService } from '@/services/notificationService';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput } from '@/lib/currency';
import {
  applyWristbandDefaults,
  ProductVariantConfigState,
  type ProductVariantApiPayload,
  toProductVariantApiPayload,
  validateProductVariantConfig,
} from '@/lib/productCustomization';

const EMPTY_STATE: ProductVariantConfigState = {
  colors: [],
  sizes: [],
  colorImages: {},
  colorHex: {},
  customizationType: '',
  colorSurcharge: '',
  noSurchargeColors: [],
  customizationPolicy: '',
  imageObjectPosition: '',
};

export function useProductVariantConfig(initial?: Partial<ProductVariantConfigState>) {
  const { region } = useCurrency();
  const [state, setState] = useState<ProductVariantConfigState>({
    ...EMPTY_STATE,
    ...initial,
  });
  const [sizeInput, setSizeInput] = useState('');
  const [uploadingColor, setUploadingColor] = useState<string | null>(null);

  const setColors = useCallback((colors: string[], colorHex?: Record<string, string>) => {
    setState((prev) => {
      const nextHex = colorHex ?? prev.colorHex;
      const prunedImages: Record<string, string> = {};
      const prunedHex: Record<string, string> = {};
      for (const c of colors) {
        if (prev.colorImages[c]) prunedImages[c] = prev.colorImages[c];
        if (nextHex[c]) prunedHex[c] = nextHex[c];
      }
      return { ...prev, colors, colorImages: prunedImages, colorHex: prunedHex };
    });
  }, []);

  const setCustomizationType = useCallback((customizationType: string) => {
    setState((prev) => {
      if (customizationType === 'wristband') {
        return applyWristbandDefaults({ ...prev, customizationType });
      }
      return {
        ...prev,
        customizationType,
        customizationPolicy: '',
      };
    });
  }, []);

  const addSize = useCallback((raw: string) => {
    const val = raw.trim();
    if (!val) return;
    setState((prev) => (prev.sizes.includes(val) ? prev : { ...prev, sizes: [...prev.sizes, val] }));
  }, []);

  const removeSize = useCallback((size: string) => {
    setState((prev) => ({ ...prev, sizes: prev.sizes.filter((s) => s !== size) }));
  }, []);

  const toggleNoSurchargeColor = useCallback((color: string, checked: boolean) => {
    setState((prev) => ({
      ...prev,
      noSurchargeColors: checked
        ? [...prev.noSurchargeColors, color]
        : prev.noSurchargeColors.filter((c) => c !== color),
    }));
  }, []);

  const handleColorImageUpload = useCallback(async (color: string, file: File) => {
    setUploadingColor(color);
    try {
      const url = await imageService.uploadImage(file);
      setState((prev) => ({ ...prev, colorImages: { ...prev.colorImages, [color]: url } }));
      notificationService.success(`${color} image uploaded`);
    } catch {
      notificationService.error(`Failed to upload ${color} image`);
    } finally {
      setUploadingColor(null);
    }
  }, []);

  const loadFromProduct = useCallback(
    (
      product: Partial<Omit<ProductVariantConfigState, 'colorSurcharge'>> & {
        colorSurcharge?: number | string | null;
      }
    ) => {
      setState({
        colors: product.colors || [],
        sizes: product.sizes || [],
        colorImages: product.colorImages || {},
        colorHex: product.colorHex || {},
        customizationType: product.customizationType || '',
        colorSurcharge:
          product.colorSurcharge != null && Number(product.colorSurcharge) > 0
            ? catalogUsdToStoreInput(Number(product.colorSurcharge), region)
            : '',
        noSurchargeColors: product.noSurchargeColors || [],
        customizationPolicy: product.customizationPolicy || '',
        imageObjectPosition: product.imageObjectPosition || '',
      });
    },
    [region]
  );

  const validate = useCallback(() => validateProductVariantConfig(state), [state]);

  const toApiPayload = useCallback(
    (mode: 'create' | 'update'): ProductVariantApiPayload => toProductVariantApiPayload(state, mode, region),
    [state, region]
  );

  return {
    state,
    sizeInput,
    setSizeInput,
    uploadingColor,
    setColors,
    setSizes: (sizes: string[]) => setState((prev) => ({ ...prev, sizes })),
    setColorImages: (colorImages: Record<string, string>) =>
      setState((prev) => ({ ...prev, colorImages })),
    setColorHex: (colorHex: Record<string, string>) => setState((prev) => ({ ...prev, colorHex })),
    setCustomizationType,
    setColorSurcharge: (colorSurcharge: string) => setState((prev) => ({ ...prev, colorSurcharge })),
    setCustomizationPolicy: (customizationPolicy: string) =>
      setState((prev) => ({ ...prev, customizationPolicy })),
    setImageObjectPosition: (imageObjectPosition: string) =>
      setState((prev) => ({ ...prev, imageObjectPosition })),
    addSize,
    removeSize,
    toggleNoSurchargeColor,
    handleColorImageUpload,
    loadFromProduct,
    validate,
    toApiPayload,
  };
}
