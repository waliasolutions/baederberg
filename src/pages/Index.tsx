import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Services from '@/components/Services';
import VideoSection from '@/components/VideoSection';
import Testimonials from '@/components/Testimonials';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';
import SEOHead, { reviewsJsonLd } from '@/components/SEOHead';
import { useHomepageTestimonials } from '@/cms/hooks/useTestimonials';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const Index = () => {
  const location = useLocation();
  const { testimonials } = useHomepageTestimonials();
  
  useEffect(() => {
    // Scroll to the anchor when loading the page with a hash
    if (location.hash) {
      // Small delay to ensure elements are rendered
      setTimeout(() => {
        const element = document.querySelector(location.hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location]);
  
  return (
    <div className="min-h-screen bg-background overflow-hidden w-full">
      <SEOHead jsonLd={[reviewsJsonLd(testimonials)]} />
      <Header />
      <Hero />
      <div className="w-full max-w-full overflow-x-hidden">
        <Services />
        <VideoSection />
        <Testimonials />
        <Contact />
        <Footer />
      </div>
    </div>
  );
};

export default Index;
