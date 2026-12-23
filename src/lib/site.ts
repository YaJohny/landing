export const SITE = {
  name: 'Jonibek Yarashev',
  url: 'https://yajohny.com',
  description:
    'Co-founder & CTO of Karmon AI. Software engineer and technology leader in Tashkent, Uzbekistan.',
  writing: 'Notes on engineering, AI and building a startup in Uzbekistan.',
} as const;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Tashkent',
});

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
