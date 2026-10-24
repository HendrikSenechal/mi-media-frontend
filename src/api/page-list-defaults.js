// The lists whose items can be added and removed in the admin, with the
// items the site ships with: shown until the list is saved in the admin
// (which then stores all its items). Each default item takes its texts from
// these translation keys; `photo` is its photo slot in the page's images.
// Plain data (no React, no Vite env), so the prerender script can use it.
export const DEFAULT_LISTS = {
  about: {
    team: [
      { id: 'mirco', photo: 1, keys: { name: 'team.mircoName', role: 'team.mircoRole' } },
      { id: 'hendrik', photo: 2, keys: { name: 'team.hendrikName', role: 'team.hendrikRole' } },
      { id: 'matteo', photo: 3, keys: { name: 'team.matteoName', role: 'team.matteoRole' } },
      { id: 'noah', photo: 4, keys: { name: 'team.noahName', role: 'team.noahRole' } },
      { id: 'alp', photo: 5, keys: { name: 'team.alpName', role: 'team.alpRole' } },
    ],
    faq: ['booking', 'packages', 'delivery', 'travel'].map((topic) => ({
      id: topic,
      keys: { question: `contact.faq.${topic}.question`, answer: `contact.faq.${topic}.answer` },
    })),
  },
};
