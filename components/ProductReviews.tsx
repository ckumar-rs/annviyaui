import { useEffect, useState, type FormEvent } from 'react';
import { reviewService, type ProductReviewSummary } from '@/services/reviewService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';

type Props = {
  productId: string;
  productName: string;
};

function Stars({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          className={`${dim} ${i < Math.round(value) ? 'text-amber-500' : 'text-slate-300'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
          aria-hidden
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

/** PDP social proof — average + list + photo / verified-buyer submit. */
export function ProductReviews({ productId, productName }: Props) {
  const [data, setData] = useState<ProductReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [openForm, setOpenForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reload = () => {
    setLoading(true);
    reviewService
      .list(productId)
      .then(setData)
      .catch(() => setData({ averageRating: 0, count: 0, reviews: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const photos = photoUrl.trim().startsWith('https://') ? [photoUrl.trim()] : [];
      await reviewService.create(productId, {
        authorName,
        rating,
        body,
        photoUrls: photos,
      });
      notificationService.success('Thanks — your review is pending moderation');
      setOpenForm(false);
      setBody('');
      setPhotoUrl('');
      setRating(5);
      reload();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not submit review'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">Customer reviews</h2>
          {loading ? (
            <div className="mt-2 space-y-2" role="status" aria-busy="true" aria-live="polite">
              <span className="sr-only">Loading reviews</span>
              <div className="h-4 w-40 shimmer rounded" />
              <div className="h-16 shimmer rounded-xl" />
            </div>
          ) : data && data.count > 0 ? (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <Stars value={data.averageRating} />
              <span className="font-semibold tabular-nums text-slate-900">{data.averageRating.toFixed(1)}</span>
              <span>· {data.count} review{data.count === 1 ? '' : 's'}</span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-500">No reviews yet — be the first for {productName}.</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpenForm((v) => !v)}
          className="touch-manipulation rounded-xl border border-teal-700/30 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-900"
        >
          {openForm ? 'Cancel' : 'Write a review'}
        </button>
      </div>

      {openForm && (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Your name</span>
            <input
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
            />
          </label>
          <div>
            <span className="text-sm font-medium text-slate-700">Rating</span>
            <div className="mt-1 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`touch-manipulation rounded-lg px-2.5 py-1.5 text-sm font-semibold ${
                    rating >= n ? 'bg-amber-500 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'
                  }`}
                  aria-label={`${n} stars`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Review</span>
            <textarea
              required
              minLength={8}
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              placeholder="Fit, quality, shipping…"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Photo URL (optional)</span>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://…"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
            />
            <span className="mt-1 block text-[11px] text-slate-500">
              https image only. Verified buyer badge appears automatically if you purchased this item.
            </span>
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="touch-manipulation rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Sending…' : 'Submit review'}
          </button>
        </form>
      )}

      {data && data.reviews.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100">
          {data.reviews.map((r) => (
            <li key={r.id} className="py-3 first:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={r.rating} size="sm" />
                <span className="text-sm font-semibold text-slate-900">{r.authorName}</span>
                {r.isVerifiedBuyer ? (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-800 ring-1 ring-teal-700/20">
                    Verified buyer
                  </span>
                ) : null}
                <span className="text-xs text-slate-400">
                  {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </div>
              {r.title && <p className="mt-1 text-sm font-medium text-slate-800">{r.title}</p>}
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{r.body}</p>
              {r.photoUrls && r.photoUrls.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.photoUrls.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={url}
                      src={url}
                      alt=""
                      className="h-20 w-20 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
