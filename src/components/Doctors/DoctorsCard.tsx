import Image from 'next/image';
import { doctorsInterface } from '@/types/doctors.ds';
import starIconAsset from '@/assets/images/Star.png';
import Link from 'next/link';
import { BsArrowRight } from 'react-icons/bs';
import CardMotion from '../Motions/cardMotion';

const starIcon: string = starIconAsset.src;

const DoctorCard = ({
  doctor,
  url,
  compact = false,
}: {
  doctor: doctorsInterface;
  url: string;
  /** Narrower hospital line for the 4-column grid on /doctors. */
  compact?: boolean;
}) => {
  const {
    name,
    averageRating,
    totalRating,
    photo,
    specialization,
    totalPatients,
    experiences,
  } = doctor;

  return (
    <CardMotion styling=''>
      <Link href={url} className='group block p-3 lg:p-5 w-full'>
        <div>
          <Image
            src={photo.imageUrl}
            alt={`${name}, ${specialization}`}
            width={400}
            height={400}
            sizes='(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 100vw'
            className='w-full h-auto rounded'
          />
        </div>
        <h2 className='text-[16px] leading-[30px] h-[30px] lg:text-[20px] lg:leading-9 text-headingColor font-[700] mt-3 lg:mt-5 '>
          {name}
        </h2>
        <div className='mt-2 lg:mt-4 flex items-center justify-between '>
          <span className='bg-primary-50 text-primary-700 py-1 px-2 lg:py-2 lg:px-6 text-[12px] leading-4 lg:text-[16px] rounded lg:leading-7 font-semibold '>
            {specialization}
          </span>
          <div className='flex items-center gap-[6px]'>
            <span className='flex items-center gap-[6px] text-[14px] leading-6 lg:text-[16px] lg:leading-7 font-semibold text-headingColor '>
              <img src={starIcon} alt='doctors app' /> {averageRating}
            </span>
            <span className='text-[14px] leading-6 lg:text-[16px] lg:leading-7 font-[400] text-textColor '>
              ({totalRating})
            </span>
          </div>
        </div>
        <div className='mt-[18px] lg:mt-5 flex items-center justify-between flex-nowrap gap-2 '>
          <div>
            <h3 className='text-[16px] leading-7 lg:text-[18px]  '>
              +{totalPatients} patients
            </h3>
            <p
              className={`truncate ${compact ? 'md:w-[100px] lg:w-[100px] xl:w-[100px]' : 'md:w-[100px] lg:w-[150px] xl:w-full'} w-full  text-[13px] lg:text-[15] leading-6 font-[400] text-textColor flex-wrap`}
            >
              {experiences?.length ? `At ${experiences[experiences.length - 1].hospital}` : 'Online consultations'}
            </p>
          </div>
          <span
            aria-hidden='true'
            className='shrink-0 flex-nowrap w-[44px] h-[44px] md:w-[30px] md:h-[30px] xl:w-[44px] xl:h-[44px] rounded-full border border-solid border-[#181A1E] flex items-center justify-center group-hover:bg-primaryColor group-hover:border-transparent'
          >
            <BsArrowRight className='group-hover:text-white w-6 h-6' />
          </span>
        </div>
      </Link>
    </CardMotion>
  );
};

export default DoctorCard;
