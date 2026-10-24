import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Section from './general/section.jsx';
import ContactLink from './general/contact-link.jsx';
import { usePageList } from '../api/page-lists.js';

export default function FAQAccordion() {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState(0);
  // The questions are a list managed in the admin (api/page-lists.js)
  const faqs = usePageList('about', 'faq');

  const toggle = (index) => {
    setOpenIndex(index === openIndex ? null : index);
  };

  return (
    <Section id="faq" bg="black" py="py-20 md:py-28" containerClassName="max-w-4xl">
      {/* Section header — gold-rule eyebrow + uppercase title, like the
          other section headers on the page, in white */}
      <div className="mb-12">
        <div className="mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em]">
          <span className="h-px w-10 gold-bg" />
          <p className="gold-text">{t('aboutPage.faqEyebrow', 'Questions')}</p>
        </div>
        <h2 className="text-3xl font-black uppercase tracking-tight text-white md:text-4xl">
          {t('contact.faq.title')}
        </h2>
      </div>

      {/* FAQ list */}
      <ul>
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;

          return (
            <li key={faq.id} className="border-t border-white/10 last:border-b">
              <button
                type="button"
                onClick={() => toggle(index)}
                aria-expanded={isOpen}
                className="group flex w-full cursor-pointer items-center justify-between py-5 text-left"
              >
                <span
                  className={`text-[16px] font-semibold transition-colors md:text-[18px] ${
                    isOpen ? 'text-white' : 'text-white/80 group-hover:text-white'
                  }`}
                >
                  {faq.question}
                </span>

                <span
                  className={`ml-4 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border pb-0.5 transition-colors duration-300 ${
                    isOpen ? 'border-gold-200 bg-gold-200 text-neutral-900' : 'border-gold-200 text-gold-200'
                  }`}
                >
                  {isOpen ? '−' : '+'}
                </span>
              </button>

              <div
                className={`grid transition-all duration-300 ease-in-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100 pb-5' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <p className="max-w-3xl text-[14px] leading-relaxed text-neutral-400 md:text-[15px]">
                    {faq.answer}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <ContactLink className="mt-10">
        {t('aboutPage.cta.faq', 'Ask your question')}
      </ContactLink>
    </Section>
  );
}
