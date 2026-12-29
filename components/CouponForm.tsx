import React, { useState } from 'react';
import { Coupon } from '@/services/couponService';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput, storeInputToCatalogUsd } from '@/lib/currency';

interface CouponFormProps {
  coupon?: Coupon;
  onSubmit: (coupon: Omit<Coupon, 'id' | 'createdAt' | 'usageCount'>) => Promise<void>;
  onCancel: () => void;
}

const labelClass = 'block text-sm font-semibold text-slate-900 mb-2';
const inputClass =
  'w-full px-4 py-3 border border-foreground/20 rounded-xl focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-primary/60 backdrop-blur-sm text-foreground placeholder-foreground/50 transition-all';

export const CouponForm: React.FC<CouponFormProps> = ({ coupon, onSubmit, onCancel }) => {
  const { region, code } = useCurrency();
  const [formData, setFormData] = useState<{
    code: string;
    discountType: 'Percentage' | 'FixedAmount';
    discountValue: number;
    expiryDate: string;
    usageLimit: string | number;
    minPurchaseAmount: number;
    maxDiscountAmount: string | number;
    isActive: boolean;
  }>({
    code: coupon?.code || '',
    discountType: coupon?.discountType || 'Percentage',
    discountValue:
      coupon?.discountType === 'FixedAmount'
        ? Number(catalogUsdToStoreInput(coupon.discountValue, region) || 0)
        : coupon?.discountValue || 0,
    expiryDate: coupon?.expiryDate ? new Date(coupon.expiryDate).toISOString().split('T')[0] : '',
    usageLimit: coupon?.usageLimit || '',
    minPurchaseAmount: Number(catalogUsdToStoreInput(coupon?.minPurchaseAmount || 0, region) || 0),
    maxDiscountAmount: coupon?.maxDiscountAmount
      ? Number(catalogUsdToStoreInput(coupon.maxDiscountAmount, region) || 0)
      : '',
    isActive: coupon?.isActive ?? true,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const discountValue =
        formData.discountType === 'FixedAmount'
          ? storeInputToCatalogUsd(formData.discountValue, region) ?? 0
          : formData.discountValue;
      await onSubmit({
        code: formData.code,
        discountType: formData.discountType as 'Percentage' | 'FixedAmount',
        discountValue,
        expiryDate: formData.expiryDate ? new Date(formData.expiryDate).toISOString() : undefined,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : undefined,
        minPurchaseAmount: storeInputToCatalogUsd(formData.minPurchaseAmount, region) ?? 0,
        maxDiscountAmount: formData.maxDiscountAmount
          ? storeInputToCatalogUsd(formData.maxDiscountAmount, region)
          : undefined,
        isActive: formData.isActive,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className={labelClass}>
          Coupon Code <span className="text-gold-400">*</span>
        </label>
        <input
          type="text"
          value={formData.code}
          onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
          required
          className={inputClass}
          placeholder="SAVE20"
        />
      </div>

      <div>
        <label className={labelClass}>
          Discount Type <span className="text-gold-400">*</span>
        </label>
        <select
          value={formData.discountType}
          onChange={(e) =>
            setFormData({ ...formData, discountType: e.target.value as 'Percentage' | 'FixedAmount' })
          }
          required
          className={inputClass}
        >
          <option value="Percentage">Percentage</option>
          <option value="FixedAmount">Fixed Amount</option>
        </select>
      </div>

      <div>
        <label className={labelClass}>
          Discount Value <span className="text-gold-400">*</span>
        </label>
        <input
          type="number"
          value={formData.discountValue}
          onChange={(e) => setFormData({ ...formData, discountValue: Number(e.target.value) })}
          required
          min="0"
          step="0.01"
          className={inputClass}
          placeholder={formData.discountType === 'Percentage' ? '20' : '10'}
        />
        <p className="mt-1 text-sm text-slate-500">
          {formData.discountType === 'Percentage'
            ? 'Enter percentage (e.g., 20 for 20%)'
            : `Enter amount in ${code}`}
        </p>
      </div>

      <div>
        <label className={labelClass}>
          Minimum Purchase Amount <span className="text-gold-400">*</span>
        </label>
        <input
          type="number"
          value={formData.minPurchaseAmount}
          onChange={(e) => setFormData({ ...formData, minPurchaseAmount: Number(e.target.value) })}
          required
          min="0"
          step="0.01"
          className={inputClass}
        />
      </div>

      {formData.discountType === 'Percentage' && (
        <div>
          <label className={labelClass}>Maximum Discount Amount (Optional)</label>
          <input
            type="number"
            value={formData.maxDiscountAmount}
            onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
            min="0"
            step="0.01"
            className={inputClass}
            placeholder="50"
          />
        </div>
      )}

      <div>
        <label className={labelClass}>Expiry Date (Optional)</label>
        <input
          type="date"
          value={formData.expiryDate}
          onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Usage Limit (Optional)</label>
        <input
          type="number"
          value={formData.usageLimit}
          onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
          min="1"
          className={inputClass}
          placeholder="100"
        />
      </div>

      <div className="flex items-center">
        <input
          type="checkbox"
          id="isActive"
          checked={formData.isActive}
          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
          className="w-4 h-4 text-button border-foreground/20 rounded focus:ring-button/50"
        />
        <label htmlFor="isActive" className="ml-2 text-sm font-semibold text-slate-900">
          Active
        </label>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="touch-manipulation px-6 py-3 rounded-xl border border-foreground/20 font-semibold text-foreground hover:bg-foreground/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="touch-manipulation px-6 py-3 rounded-xl bg-button text-button-text font-semibold hover:bg-button-200 disabled:opacity-50"
        >
          {loading ? 'Saving…' : coupon ? 'Update coupon' : 'Create coupon'}
        </button>
      </div>
    </form>
  );
};
