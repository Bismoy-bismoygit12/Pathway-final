'use client';

import React from 'react';
import { Link } from '@/lib/router';
import { ShieldCheck, PhoneCall, ArrowRight } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { useCms } from '../../context/CmsContext';
import { LogoMark } from '../common/Logo';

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
    <footer className="border-t border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-black/40 text-slate-600 dark:text-slate-400 text-sm transition-colors">
      <div className="metrics-band !shadow-none text-white py-7 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/25">
              <PhoneCall className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-semibold text-white">
                {bannerHeading}
              </h3>
              <p className="text-sm text-orange-50/90 font-normal">{bannerSubtext}</p>
            </div>
          </div>

          <Link
            to={bannerButtonLink}
            className="group px-6 py-3 rounded-full bg-white hover:bg-orange-50 text-slate-900 font-semibold text-sm shadow-lg shadow-black/20 transition flex items-center gap-2 whitespace-nowrap"
          >
            <span>{bannerButtonText}</span>
            <ArrowRight className="w-4 h-4 text-blue-700 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="space-y-4 col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <LogoMark className="w-9 h-9 text-stone-900 dark:text-white shrink-0" />
              <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                {t('app.name')}
              </span>
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs">{brandTagline}</p>

            <div className="inline-flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-300 font-semibold bg-blue-50 dark:bg-orange-500/10 px-3 py-1.5 rounded-full border border-blue-100 dark:border-orange-400/20">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{privacyBadge}</span>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.id}>
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-4">
                {isBn ? col.headingBn : col.headingEn}
              </h4>
              <ul className="space-y-2.5">
                {(col.links || []).map((lnk: any) => (
                  <li key={lnk.id}>
                    <Link
                      to={String(lnk.url || '/').replace(/\.$/, '')}
                      className="inline-block hover:text-blue-600 dark:hover:text-blue-400 hover:translate-x-0.5 transition"
                    >
                      {isBn ? lnk.labelBn : lnk.labelEn}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-slate-200/80 dark:border-white/[0.07] flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
            {disclaimer}
          </p>
          <div className="text-xs text-slate-400 shrink-0">{copyright}</div>
        </div>
      </div>
    </footer>
  );
};
