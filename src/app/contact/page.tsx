import { pageMetadata } from '@/constants/site';
import Contact from '@/views/Contact';

export const metadata = pageMetadata({
  title: 'Contact Us',
  description:
    'Contact CareConnect support for help with bookings, payments and refunds, your account or technical problems. We usually reply within 1 business day.',
  path: '/contact',
});

export default function Page() {
  return <Contact />;
}
