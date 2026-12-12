import Image from 'next/image';
import aboutImgAsset from '@/assets/images/about.png';
import aboutCardImgAsset from '@/assets/images/about-card.png';
import Link from 'next/link';
import Button from '../../Button';
import {
  MotionDiv,
  imageVariant,
  cardImageVariant,
  textContainerVariant,
  textItemVariant,
  sectionViewport,
} from '@/components/Motions/flexMotion';


const Recognition = (): React.JSX.Element => {
  return (
    <section id='about' className='scroll-mt-24'>
      <div className='container'>
        <div className='flex justify-between gap-[80px] xl:gap-0 flex-col lg:flex-row items-center'>
          <MotionDiv
            initial='hidden'
            whileInView='show'
            viewport={sectionViewport}
            variants={imageVariant}
            className='relative w-[100%] lg:w-[50%] z-0 order-2 lg:order-1'
          >
            <div className='w-[80%]'>
              <Image src={aboutImgAsset} alt='A CareConnect doctor with a patient' sizes='(min-width: 768px) 470px, 100vw' className='w-full h-full' />
            </div>
            <MotionDiv
              initial='hidden'
              whileInView='show'
              viewport={sectionViewport}
              variants={cardImageVariant}
              className='absolute z-20 right-0 left-auto bottom-[20px] w-[45%] max-w-[180px] sm:right-auto sm:max-w-none sm:left-[370px] sm:bottom-[60px] sm:w-[200px] md:left-[450px] md:bottom-[100px] md:w-[250px] lg:left-[260px] lg:bottom-[60px] lg:w-[200px] xl:left-[350px] xl:bottom-[50px] xl:w-[250px] 2xl:left-[430px] 2xl:bottom-[100px] 2xl:w-[300px]'
            >
              <Image src={aboutCardImgAsset} alt='' sizes='334px' className='w-full h-full' />
            </MotionDiv>
          </MotionDiv>

          <MotionDiv
            initial='hidden'
            whileInView='show'
            viewport={sectionViewport}
            variants={textContainerVariant}
            className='w-[100%] lg:w-[40%] order-1 lg:order-2'
          >
            <MotionDiv variants={textItemVariant}>
              <h2 className='heading'>Trusted care, wherever you are</h2>
            </MotionDiv>
            <MotionDiv variants={textItemVariant}>
              <p className='text__para'>
                Patients around the world rely on CareConnect to reach qualified,
                verified doctors quickly and safely, from home, work or wherever
                life takes them.
              </p>
            </MotionDiv>
            <MotionDiv variants={textItemVariant}>
              <p className='text__para mt-[30px] mb-5'>
                Our best is something we strive for each day, caring for our
                patients and not looking back at what we accomplished but
                towards what we can do tomorrow.
              </p>
            </MotionDiv>
            <MotionDiv variants={textItemVariant}>
              <Link href='/'>
                <Button
                  title='Learn More'
                  px='md:px-[56px] px-[30px]'
                  py='md:py-4 py-3'
                />
              </Link>
            </MotionDiv>
          </MotionDiv>
        </div>
      </div>
    </section>
  );
};

export default Recognition;
