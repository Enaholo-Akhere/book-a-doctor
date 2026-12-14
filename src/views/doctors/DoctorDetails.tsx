'use client';
import Image from 'next/image';
import starIconAsset from '@/assets/images/Star.png';
import DoctorAbout from '../../components/Doctors/DoctorAbout';
import Feedback from '../../components/Doctors/Feedback';
import SidePanel from '../../components/Doctors/SidePanel';
import { useState } from 'react';
import { doctorsInterface } from '@/types/doctors.ds';
import { useGetDoctorById } from '@/Hook/useDoctors';
import { useParams } from 'next/navigation';
import Loading from '@/components/Loader';
import Error from '@/components/Error';
import { handleAxiosError } from '@/utils/axiosError';
import type { DoctorResponse } from '@/library/api/server';

const starIcon: string = starIconAsset.src;

const DoctorDetails = ({ initialDoctor }: { initialDoctor?: DoctorResponse }) => {
  const [tab, setTab] = useState<string>('about');
  // An id or a slug; the API accepts either.
  const { slug } = useParams<{ slug: string }>();
  const { isLoading, data, isError, error } = useGetDoctorById(slug || '', initialDoctor);

  const doctorData: doctorsInterface | undefined = data?.data;

  return (
    <section>
      <div className='max-w-[1170px] px-5 mx-auto  '>
        {isLoading && <Loading />}
        {isError && <Error errorMessage={handleAxiosError(error)} />}
        {!isLoading && !isError && doctorData && (
          <div className='grid grid-cols-1 gap-[50px] md:grid-cols-3'>
            <div className='md:col-span-2'>
              <div className='flex items-center gap-5'>
                <figure className='max-w-[200px] max-h-[200px] '>
                  <Image
                    src={doctorData.photo.imageUrl}
                    alt={`${doctorData.name}, ${doctorData.specialization}`}
                    width={200}
                    height={200}
                    priority
                    className='w-full h-auto'
                  />
                </figure>
                <div>
                  <span className='bg-primary-50 text-primary-700 py-1 px-6 lg:py-2 lg:px-6 text-[12px] rounded leading-4 lg:text-[16px] lg:leading-7 font-semibold '>
                    {doctorData?.specialization}
                  </span>
                  <h1 className='text-headingColor text-[22px] leading-9 mt-3 font-bold  '>
                    {doctorData?.name}
                  </h1>
                  <div className='flex items-center gap-[6px] '>
                    <span className='flex items-center gap-[6px] text-[14px] leading-5 lg:text-[16px] lg:leading-7 font-semibold text-headingColor '>
                      <img src={starIcon} alt='Doctors' />
                      {doctorData?.averageRating}
                    </span>
                    <span className='text-[14px] leading-6 lg:text-[16px] lg:leading-7 font-[400] text-textColor '>
                      {doctorData?.totalRating}{' '}
                      {doctorData?.totalRating > 1 ? 'ratings' : 'rating'}
                    </span>
                  </div>
                  <p className='text__para text-[14px] leading-5 md:text-[15px] lg:max-w-[390px] '>
                    {doctorData?.bio}
                  </p>
                </div>
              </div>

              <div className='mt-[50px] border-b border-solid border-[#0066ff34] '>
                <button
                  onClick={() => setTab('about')}
                  className={`${
                    tab === 'about' &&
                    'border-b border-solid border-primaryColor'
                  } py-2 px-5 mr-5 text-[16px] leading-7 text-headingColor font-semibold cursor-pointer `}
                >
                  About
                </button>
                <button
                  onClick={() => setTab('feedback')}
                  className={`${
                    tab === 'feedback' &&
                    'border-b border-solid border-primaryColor'
                  } py-2 px-5 mr-5 text-[16px] leading-7 text-headingColor font-semibold cursor-pointer`}
                >
                  Feedback
                </button>
              </div>
              <div className='mt-[50px] '>
                {tab === 'about' && <DoctorAbout data={doctorData} />}
                {tab === 'feedback' && <Feedback doctorData={doctorData} />}
              </div>
            </div>
            <div>
              <SidePanel data={doctorData} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default DoctorDetails;
