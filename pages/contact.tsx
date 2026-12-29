import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { StructuredData } from '@/components/StructuredData';
import { HelpComposer, helpComposerStorage } from '@/components/HelpComposer';
import { notificationService } from '@/services/notificationService';
import apiClient from '@/services/apiClient';
import { useRecaptcha } from '@/utils/useRecaptcha';
import { useStorefrontSettings } from '@/hooks/useStorefrontSettings';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { getSiteUrl } from '@/lib/siteUrl';

export default function ContactUs() {
  const router = useRouter();
  const { storeName } = useStoreBrand();
  const brand = storeName.trim() || 'Annviya';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const { storefront } = useStorefrontSettings();
  const [loading, setLoading] = useState(false);
  const { executeRecaptcha } = useRecaptcha();

  useEffect(() => {
    if (!router.isReady) return;
    if (router.query.from !== 'help-composer') return;
    try {
      const msg = sessionStorage.getItem(helpComposerStorage.MESSAGE_KEY);
      const photo = sessionStorage.getItem(helpComposerStorage.PHOTO_KEY);
      if (msg) {
        setFormData((prev) => ({
          ...prev,
          subject: prev.subject || 'Product inquiry',
          message: msg,
        }));
        sessionStorage.removeItem(helpComposerStorage.MESSAGE_KEY);
      }
      if (photo) {
        setPhotoPreview(photo);
        sessionStorage.removeItem(helpComposerStorage.PHOTO_KEY);
      }
    } catch {
      /* ignore */
    }
  }, [router.isReady, router.query.from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Get reCAPTCHA token
      const captchaToken = await executeRecaptcha('contact');

      const messageWithPhoto = photoPreview
        ? `${formData.message.trim()}\n\n[Customer attached a photo via help composer — please check follow-up or reply to request re-upload if needed.]`
        : formData.message;

      const response = await apiClient.post('/contact', {
        ...formData,
        message: messageWithPhoto,
        captchaToken,
      });
      notificationService.success(response.data.message || 'Thank you! We will get back to you soon.');
      setFormData({ name: '', email: '', subject: '', message: '' });
      setPhotoPreview(null);
    } catch (error: any) {
      notificationService.error(
        error.response?.data?.message || 'Failed to send message. Please try again later.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <>
      <SEO
        title="Contact Annviya — rice orders and support"
        description="Contact Annviya for rice orders, delivery questions, and support. Reach the store by the contact form, WhatsApp, Facebook, or Instagram."
        keywords="contact Annviya, rice order support, Contrivya"
      />
      <StructuredData type="Organization" />
      <StructuredData
        type="BreadcrumbList"
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: getSiteUrl() },
            { '@type': 'ListItem', position: 2, name: `Contact ${brand}`, item: `${getSiteUrl()}/contact` },
          ],
        }}
      />
      <Layout>
      <div className="bg-primary py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Contact {brand}
          </h1>
          <p className="text-xl text-foreground/80">
            We&apos;d love to hear from you. Get in touch with our team.
          </p>
        </div>
      </div>

      {storefront?.helpComposerEnabled && storefront.helpComposerOnContact && (
        <div className="page-shell max-w-3xl pb-4 pt-8">
          <HelpComposer settings={storefront} />
        </div>
      )}

      <section className="py-24 md:py-32 bg-primary relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Information */}
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-6">Get in Touch</h2>
              <p className="text-foreground/80 mb-8">
                Have a question or need assistance? We&apos;re here to help. Reach out to us through
                any of the following channels.
              </p>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-button/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 border border-button/30 shadow-sm">
                    <svg
                      className="w-6 h-6 text-button"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Email</h3>
                    <a
                      href="mailto:admin@storepilot.local"
                      className="text-button hover:text-button-200"
                    >
                      admin@storepilot.local
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-button/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 border border-button/30 shadow-sm">
                    <svg
                      className="w-6 h-6 text-button"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Phone</h3>
                    <a
                      href="tel:+15042486331"
                      className="text-button hover:text-button-200"
                    >
                      +1 (504) 248-6331
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-button/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 border border-button/30 shadow-sm">
                    <svg
                      className="w-6 h-6 text-button"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Address</h3>
                    <p className="text-foreground/80">
                      New Orleans, Louisiana<br />
                      United States
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-button/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 border border-button/30 shadow-sm">
                    <svg
                      className="w-6 h-6 text-button"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Business Hours</h3>
                    <p className="text-foreground/80">
                      Monday - Friday: 9:00 AM - 6:00 PM EST<br />
                      Saturday: 10:00 AM - 4:00 PM EST<br />
                      Sunday: Closed
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-6">Send us a Message</h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-semibold text-foreground mb-2"
                  >
                    Your Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-white text-foreground placeholder-foreground/50 shadow-sm"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-foreground mb-2"
                  >
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-white text-foreground placeholder-foreground/50 shadow-sm"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="subject"
                    className="block text-sm font-semibold text-foreground mb-2"
                  >
                    Subject *
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-white text-foreground placeholder-foreground/50 shadow-sm"
                  >
                    <option value="">Select a subject</option>
                    <option value="order">Order Inquiry</option>
                    <option value="shipping">Shipping & Delivery</option>
                    <option value="return">Returns & Refunds</option>
                    <option value="product">Product Question</option>
                    <option value="account">Account Issue</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="block text-sm font-semibold text-foreground mb-2"
                  >
                    Message *
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={6}
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-white text-foreground placeholder-foreground/50 resize-none shadow-sm"
                    placeholder="Tell us how we can help..."
                  />
                  {photoPreview && (
                    <div className="mt-3 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt="Attached from help composer"
                        className="h-20 w-20 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800">Photo attached</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Reference is noted on your message. Remove if you do not want to include it.
                        </p>
                        <button
                          type="button"
                          onClick={() => setPhotoPreview(null)}
                          className="mt-2 text-xs font-semibold text-teal-800 underline"
                        >
                          Remove photo
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-button text-button-text font-semibold py-3 px-6 rounded-xl hover:bg-button-200 transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg
                        className="animate-spin h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Sending...
                    </span>
                  ) : (
                    'Send Message'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
      </Layout>
    </>
  );
}

