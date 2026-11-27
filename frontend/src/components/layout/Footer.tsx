import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, PhoneCall, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useCms } from '../../context/CmsContext';

export const Footer: React.FC = () => {
  const { language, t } = useLanguage();
  const { sections } = useCms();
  const isBn = language === 'bn';

  const footerCms = sections.footer || {};
  const bannerHeading = isBn
    ? footerCms.bannerHeadingBn || 'একটি সুস্থ আগামীর জন্য আপনার পাশে'
    : footerCms.bannerHeadingEn || 'Dedicated to Your Health & Well-Being';
  const bannerSubtext = isBn
    ? footerCms.bannerSubtextBn || 'গোপনীয় ও নির্ভরযোগ্য সহযোগিতায় প্রতিটি পদক্ষেপ হোক আত্মবিশ্বাসী।'
    : footerCms.bannerSubtextEn || 'Accessible recovery tools and verified psychiatric consultations across Bangladesh.';
  const bannerButtonText = isBn
    ? footerCms.bannerButtonTextBn || 'জরুরি সহায়তা নিন'
    : footerCms.bannerButtonTextEn || 'Get Help Now';
  const bannerButtonLink = footerCms.bannerButtonLink || '/emergency';

  const brandTagline = isBn
    ? footerCms.brandTaglineBn || t('app.tagline')
    : footerCms.brandTaglineEn || t('app.tagline');
  const privacyBadge = isBn
    ? footerCms.privacyBadgeBn || '১০০% তথ্য গোপনীয়তার অঙ্গীকার'
    : footerCms.privacyBadgeEn || 'Zero-tracking privacy pledge';
  const disclaimer = isBn
    ? footerCms.disclaimerBn || t('app.disclaimer')
    : footerCms.disclaimerEn || t('app.disclaimer');
  const copyright = footerCms.copyrightText || `© ${new Date().getFullYear()} Pathway. All rights reserved.`;

  const defaultColumns = [
    {
      id: 'fc-1',
      headingEn: 'Support & Care',
      headingBn: 'সেবাসমূহ',
      links: [
        { id: 'fl-1', url: '/doctors', labelEn: 'Find Psychiatrist', labelBn: 'ডাক্তার খুঁজুন' },
        { id: 'fl-2', url: '/services', labelEn: 'Services', labelBn: 'সেবাসমূহ' },
        { id: 'fl-3', url: '/library', labelEn: 'Educational Library', labelBn: 'তথ্যভাণ্ডার' },
        { id: 'fl-4', url: '/emergency', labelEn: 'Get Help Now', labelBn: 'জরুরি সহায়তা' },
      ],
    },
    {
      id: 'fc-2',
      headingEn: 'Company & Help',
      headingBn: 'তথ্য ও সহায়তা',
      links: [
        { id: 'fl-5', url: '/about', labelEn: 'About Us', labelBn: 'আমাদের সম্পর্কে' },
        { id: 'fl-6', url: '/pricing', labelEn: 'Pricing', labelBn: 'প্ল্যানসমূহ' },
        { id: 'fl-7', url: '/faq', labelEn: 'FAQ', labelBn: 'সচরাচর জিজ্ঞাসা' },
        { id: 'fl-8', url: '/contact', labelEn: 'Contact Us', labelBn: 'যোগাযোগ' },
      ],
    },
    {
      id: 'fc-3',
      headingEn: 'Professionals & Legal',
      headingBn: 'চিকিৎসক ও নীতিমালা',
      links: [
        { id: 'fl-9', url: '/register/doctor', labelEn: 'Join as a Doctor', labelBn: 'ডাক্তার হিসেবে নিবন্ধন' },
        { id: 'fl-10', url: '/privacy', labelEn: 'Privacy Policy', labelBn: 'গোপনীয়তা নীতি' },
        { id: 'fl-11', url: '/terms', labelEn: 'Terms of Service', labelBn: 'ব্যবহারের শর্তাবলী' },
        { id: 'fl-12', url: '/cookies', labelEn: 'Cookie Policy', labelBn: 'কুকি নীতি' },
      ],
    },
  ];

  const columns: any[] = Array.isArray(footerCms.columns) && footerCms.columns.length > 0
    ? footerCms.columns
    : defaultColumns;

  return (
    <footer className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs transition-colors">
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20">
              <PhoneCall className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                {bannerHeading}
              </h3>
              <p className="text-xs text-blue-100 font-normal">{bannerSubtext}</p>
            </div>
          </div>

          <Link
            to={bannerButtonLink}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-900 font-bold text-xs shadow-md transition flex items-center gap-2 whitespace-nowrap"
          >
            <span>{bannerButtonText}</span>
            <ArrowRight className="w-4 h-4 text-blue-700" />
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3.5 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-700 flex items-center justify-center p-1.5 shadow-sm shadow-blue-700/20">
                <div className="w-full h-full relative flex items-center justify-center">
                  <div className="absolute w-full h-1.5 bg-cyan-400 rounded-full" />
                  <div className="absolute h-full w-1.5 bg-white rounded-full" />
                </div>
              </div>
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                {t('app.name')}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{brandTagline}</p>

            <div className="inline-flex items-center gap-1.5 text-[11px] text-blue-700 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-md border border-blue-100 dark:border-blue-900/40">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{privacyBadge}</span>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.id}>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider mb-3">
                {isBn ? col.headingBn : col.headingEn}
              </h4>
              <ul className="space-y-2">
                {(col.links || []).map((lnk: any) => (
                  <li key={lnk.id}>
                    <Link
                      to={String(lnk.url || '/').replace(/\.$/, '')}
                      className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                    >
                      {isBn ? lnk.labelBn : lnk.labelEn}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
            {disclaimer}
          </p>
          <div className="text-[11px] text-slate-400 shrink-0">{copyright}</div>
        </div>
      </div>
    </footer>
  );
};
