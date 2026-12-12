import Image from 'next/image';
import Link from 'next/link';
import {
  socialLinks,
  quickLink01,
  quickLinks02,
  quickLinks03,
} from '@/components/quick-links';
import { QuickLinkInterface, SocialLinkInterface } from '@/types/doctors.ds';

const logo = '/CareConnect-logo.png';

const Footer = () => {
  const year = new Date().getFullYear();
  return (
    <footer className='pb-16 pt-10 '>
      <div className=' w-full m-auto'>
        <div className='container'>
          <div className='flex justify-between flex-col md:flex-row flex-wrap gap-[35px]'>
            <div className='w-full md:w-[250px] h-full'>
              <div className='w-[150px] h-full'>
                <Image
                  src={logo}
                  alt='CareConnect'
                  width={1069}
                  height={183}
                  sizes='150px'
                  className='w-[100%] h-[100%]'
                />
              </div>

              <div className='flex items-center gap-3 mt-4'>
                {socialLinks.map(
                  (socials: SocialLinkInterface, index: number) => (
                    <Link href={socials.path} key={index + 'social-link'} aria-label={socials.label}>
                      <div className='w-9 h-9 border border-solid border-[#1B1A1E] rounded-full flex items-center justify-center group hover:bg-primaryColor hover:border-none '>
                        {socials.icon}
                      </div>
                    </Link>
                  )
                )}
              </div>
            </div>
            <div>
              <h2 className='text-[20px] leading-[30px] font-[700] mb-6 text-headingColor '>
                Quick Links
              </h2>
              <ul>
                {quickLink01.map((qLink: QuickLinkInterface, index: number) => (
                  <li key={index + 'quick-link'} className='mb-4'>
                    <Link
                      href={qLink.path}
                      className='text-[15px] leading-7 font-[400] text-textColor '
                    >
                      {qLink.display}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className='text-[20px] leading-[30px] font-[700] mb-6 text-headingColor '>
                I want to:
              </h2>
              <ul>
                {quickLinks02.map(
                  (qLink: QuickLinkInterface, index: number) => (
                    <li key={index + 'quick-link'} className='mb-4'>
                      <Link
                        href={qLink.path}
                        className='text-[15px] leading-7 font-[400] text-textColor '
                      >
                        {qLink.display}
                      </Link>
                    </li>
                  )
                )}
              </ul>
            </div>
            <div>
              <h2 className='text-[20px] leading-[30px] font-[700] mb-6 text-headingColor '>
                Support
              </h2>
              <ul>
                {quickLinks03.map(
                  (qLink: QuickLinkInterface, index: number) => (
                    <li key={index + 'quick-link'} className='mb-4'>
                      <Link
                        href={qLink.path}
                        className='text-[15px] leading-7 font-[400] text-textColor '
                      >
                        {qLink.display}
                      </Link>
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
          <div className='border-t border-solid border-slate-100 pt-5 flex items-center justify-between flex-wrap gap-2'>
            <p className='text-[13px] text-slate-500'>
              © {year} CareConnect. Developed by Enaholo Akhere.
            </p>
            <div className='flex items-center gap-1 text-[13px] text-slate-500'>
              <span>🔒</span> Secure &amp; confidential
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
