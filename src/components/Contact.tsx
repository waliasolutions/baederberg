import { useState } from 'react';
import { Phone, Mail, MapPin, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSectionContent } from '@/cms/context/ContentProvider';
import { useSpamProtection } from '@/hooks/use-spam-protection';
import { telHref } from '@/lib/utils';

interface ContactContent {
  heading?: string;
  subheading?: string;
  phone?: string;
  email?: string;
  company?: string;
  street?: string;
  city?: string;
}

const Contact = () => {
  const contactContent = useSectionContent<ContactContent>('contact');
  
  const heading = contactContent?.heading || 'Kontakt';
  const subheading = contactContent?.subheading || 'Wir freuen uns darauf, Sie kennenzulernen und Ihre Ideen zu hören. Schreiben Sie uns oder rufen Sie an.';
  const phone = contactContent?.phone || '+41 76 753 44 78';
  const email = contactContent?.email || 'info@baederberg.ch';
  const company = contactContent?.company || 'Bäderberg GmbH';
  const street = contactContent?.street || 'Zugerstrasse 18';
  const city = contactContent?.city || '8805 Richterswil';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    service: '',
    message: ''
  });
  const { honeypotProps, getSpamFields, isSpamLikely } = useSpamProtection();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setIsError(false);
    setErrorMessage('');

    if (isSpamLikely()) {
      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 5000);
      setFormData({ name: '', email: '', phone: '', service: '', message: '' });
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-contact-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ...formData, ...getSpamFields() }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Fehler beim Senden der Nachricht');
      }

      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 5000);
      setFormData({ name: '', email: '', phone: '', service: '', message: '' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).dataLayer?.push({ event: 'contact_form_submitted' });
    } catch (error) {
      console.error('Contact form error:', error);
      setIsError(true);
      setErrorMessage(
        error instanceof Error 
          ? error.message 
          : 'Es ist ein Fehler aufgetreten. Bitte versuchen Sie es später erneut.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    { icon: <Phone size={18} />, title: "Telefon", content: <a href={telHref(phone)} className="hover:text-primary transition-colors">{phone}</a> },
    { icon: <Mail size={18} />, title: "E-Mail", content: <a href={`mailto:${email}`} className="hover:text-primary transition-colors">{email}</a> },
    { 
      icon: <MapPin size={18} />, 
      title: "Unser Standort", 
      content: <>{company}<br />{street}<br />{city}</>
    }
  ];

  return (
    <section id="contact" className="py-20 md:py-28">
      <div className="container px-6 md:px-12">
        <motion.div 
          className="text-center max-w-3xl mx-auto mb-12" 
          initial={{ opacity: 0, y: 20 }} 
          whileInView={{ opacity: 1, y: 0 }} 
          viewport={{ once: true }} 
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight mb-6">
            {heading}
          </h2>
          <p className="text-muted-foreground text-base md:text-lg">
            {subheading}
          </p>
        </motion.div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <motion.div 
            className="bg-white rounded-2xl p-8 shadow-sm" 
            initial={{ opacity: 0, x: -30 }} 
            whileInView={{ opacity: 1, x: 0 }} 
            viewport={{ once: true }} 
            transition={{ duration: 0.6 }}
          >
            <h4 className="text-xl md:text-2xl font-semibold mb-6">
              Schreiben Sie uns
            </h4>
            
            {isSuccess && (
              <div className="mb-6 p-4 bg-green-50 text-green-800 rounded-lg">
                Vielen Dank für Ihre Nachricht! Wir melden uns bald bei Ihnen.
              </div>
            )}
            
            {isError && (
              <div className="mb-6 p-4 bg-red-50 text-red-800 rounded-lg">
                {errorMessage}
              </div>
            )}
            
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-muted-foreground mb-1">Name</label>
                  <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required maxLength={100} className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[44px]" />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-muted-foreground mb-1">E-Mail</label>
                  <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} required maxLength={254} className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[44px]" />
                </div>
              </div>
              
              <div className="mb-4">
                <label htmlFor="phone" className="block text-sm font-medium text-muted-foreground mb-1">Telefon</label>
                <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} maxLength={30} className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[44px]" />
              </div>
              
              <div aria-hidden="true" style={{ position: 'absolute', left: '-5000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' }}>
                <label htmlFor="_hp_fax">Fax</label>
                <input type="text" {...honeypotProps('_hp_fax')} />
                <label htmlFor="_hp_url">Website</label>
                <input type="text" {...honeypotProps('_hp_url')} />
              </div>

              <div className="mb-4">
                <label htmlFor="service" className="block text-sm font-medium text-muted-foreground mb-1">Leistung</label>
                <select id="service" name="service" value={formData.service} onChange={handleChange} className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white min-h-[44px]">
                  <option value="">Bitte wählen</option>
                  <option value="Badumbau">Badumbau</option>
                  <option value="Innenausbau">Innenausbau</option>
                </select>
              </div>
              
              <div className="mb-6">
                <label htmlFor="message" className="block text-sm font-medium text-muted-foreground mb-1">Nachricht</label>
                <textarea id="message" name="message" value={formData.message} onChange={handleChange} rows={4} maxLength={2000} className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"></textarea>
              </div>
              
              <button 
                type="submit" 
                disabled={isSubmitting} 
                className="w-full px-6 py-3 bg-primary text-primary-foreground rounded-lg flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Wird gesendet...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Nachricht senden
                  </>
                )}
              </button>
            </form>
          </motion.div>
          
          <div>
            <motion.div 
              className="bg-white rounded-2xl p-8 shadow-sm mb-8" 
              initial={{ opacity: 0, x: 30 }} 
              whileInView={{ opacity: 1, x: 0 }} 
              viewport={{ once: true }} 
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <h4 className="text-xl md:text-2xl font-semibold mb-6">So erreichen Sie uns</h4>
              
              <div className="space-y-6">
                {contactInfo.map((item, index) => (
                  <div 
                    key={item.title} 
                    className="flex items-start gap-4"
                  >
                    <div className="mt-1 h-8 w-8 flex items-center justify-center rounded-full bg-primary/10 text-primary">
                      {item.icon}
                    </div>
                    <div>
                      <h5 className="font-medium mb-1">{item.title}</h5>
                      <div className="text-muted-foreground">{item.content}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
            
            <motion.div 
              className="bg-white rounded-2xl p-8 shadow-sm" 
              initial={{ opacity: 0, x: 30 }} 
              whileInView={{ opacity: 1, x: 0 }} 
              viewport={{ once: true }} 
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h4 className="text-xl md:text-2xl font-semibold mb-6">Wann Sie uns erreichen</h4>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Montag - Freitag</span>
                  <span className="font-medium">08:00 - 18:00</span>
                </div>
                <div className="flex justify-between">
                  <span>Samstag</span>
                  <span className="font-medium">09:00 - 16:00</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
