import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle2, AlertCircle, Loader2, Award, ArrowRight } from 'lucide-react';
import { SectionHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { useSiteData } from '@/context/SiteContext';

export function VolunteerPage() {
  const { t } = useSiteData();

  const PERKS = [
    { icon: '🏰', title: t('किल्ले भेटी', 'Fort Visits'), desc: t('संघटित किल्ला भेटींमध्ये मोफत सहभाग.', 'Free participation in organized fort visits.') },
    { icon: '📜', title: t('डिजिटल प्रमाणपत्र', 'Digital Certificate'), desc: t('प्रत्येक मोहिमेनंतर अधिकृत डिजिटल प्रमाणपत्र मिळते.', 'Receive an official digital certificate after every campaign.') },
    { icon: '👕', title: t('GSP किट', 'GSP Volunteer Kit'), desc: t('गडकिल्ले सेवक टी-शर्ट आणि सुरक्षा किट मिळते.', 'Get a volunteer t-shirt and safety kit.') },
    { icon: '🤝', title: t('समान विचारांचे मित्र', 'Like-minded Friends'), desc: t('महाराष्ट्रभरातील इतिहासप्रेमी गडकिल्ले सेवकांशी ओळख.', 'Connect with history lovers from all over Maharashtra.') },
    { icon: '📚', title: t('प्रशिक्षण', 'Training'), desc: t('संवर्धन तंत्र, प्रथमोपचार आणि इतिहास प्रशिक्षण.', 'Training in conservation techniques, first aid, and history.') },
    { icon: '🏆', title: t('वारसा सन्मान', 'Heritage Recognition'), desc: t('प्रत्येक मोहिमेनंतर विशेष सन्मान व ओळख.', 'Special recognition and honors after each campaign.') },
  ];

  const INTERESTS = [
    { id: 'clean', label: t('🧹 स्वच्छता मोहीम', '🧹 Cleanliness Drive') },
    { id: 'trek', label: t('🥾 ट्रेकिंग व दुर्गभ्रमण', '🥾 Trekking & Exploration') },
    { id: 'conservation', label: t('🧱 वास्तू संवर्धन', '🧱 Architecture Conservation') },
    { id: 'education', label: t('🎓 शिक्षण व जनजागृती', '🎓 Education & Awareness') },
    { id: 'photo', label: t('📷 छायाचित्रण व दस्तऐवजीकरण', '📷 Photography & Documentation') },
    { id: 'history', label: t('📚 इतिहास संशोधन', '📚 History Research') },
  ];

  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [calculatedAge, setCalculatedAge] = useState<number | null>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState(t('पुणे', 'Pune'));
  const [occupation, setOccupation] = useState('');
  const [conservationExperience, setConservationExperience] = useState(t('नवशिके (पहिल्यांदाच)', 'Beginner'));
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['clean', 'trek']);
  const [about, setAbout] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<{
    name: string;
    id: string;
    certCode: string;
  } | null>(null);

  const getTodayDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleDobChange = (dobValue: string) => {
    setDateOfBirth(dobValue);
    if (!dobValue) {
      setCalculatedAge(null);
      return;
    }
    const parts = dobValue.split('-').map(Number);
    if (parts.length === 3) {
      const [year, month, day] = parts;
      const today = new Date();
      let age = today.getFullYear() - year;
      const m = (today.getMonth() + 1) - month;
      if (m < 0 || (m === 0 && today.getDate() < day)) {
        age--;
      }
      setCalculatedAge(age >= 0 ? age : null);
    } else {
      setCalculatedAge(null);
    }
  };

  const toggleInterest = (id: string) => {
    setSelectedInterests(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    // Frontend validations
    if (!dateOfBirth) {
      setError(t('कृपया आपली जन्मतारीख निवडा.', 'Please select your date of birth.'));
      setSubmitting(false);
      return;
    }

    const todayStr = getTodayDateString();
    if (dateOfBirth > todayStr) {
      setError(t('भविष्यातील जन्मतारीख स्वीकारली जाणार नाही.', 'Date of birth cannot be in the future.'));
      setSubmitting(false);
      return;
    }

    if (!occupation.trim()) {
      setError(t('कृपया आपला व्यवसाय किंवा शिक्षण नमूद करा.', 'Please enter your occupation or education.'));
      setSubmitting(false);
      return;
    }

    try {
      const res = await api.registerVolunteer({
        fullName: fullName.trim(),
        dateOfBirth,
        age: calculatedAge,
        phone: phone.trim(),
        email: email.trim(),
        district,
        occupation: occupation.trim(),
        interests: selectedInterests,
        trekkingExperience: conservationExperience,
        about: about.trim(),
      });

      setRegisteredUser({
        name: fullName.trim(),
        id: res.id,
        certCode: res.certCode || '',
      });
    } catch (err: any) {
      setError(err.message || t('नोंदणी करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.', 'Registration error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F9F2E3] min-h-screen pt-[68px]">
      <Helmet>
        <title>{t('गडकिल्ले सेवक बना | गडकिल्ले', 'Become a Fort Volunteer | Gadkille')}</title>
      </Helmet>
      
      <div className="bg-[#1A1008] py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <div className="inline-flex items-center gap-2 mb-4 font-cinzel text-xs uppercase tracking-widest text-[#D4A955]">
            <span className="w-6 h-px bg-[#B58A45]" /> {t('आमच्यासोबत या', 'Join Us')}{' '}
            <span className="w-6 h-px bg-[#B58A45]" />
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-black text-[#F3E8D0] mb-4">
            {t('गडकिल्ले सेवक बना', 'Become a Fort Volunteer')}
          </h1>
          <p className="text-[rgba(243,232,208,0.65)] max-w-lg mx-auto">
            {t('आपल्या वेळाचे योगदान द्या. महाराष्ट्राच्या पराक्रमी इतिहासाचे रक्षण करण्यात आपला सहभाग नोंदवा.', 'Contribute your time. Register your participation in protecting the glorious history of Maharashtra.')}
          </p>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-6 py-16 space-y-16">
        <div>
          <SectionHeader eyebrow={t('गडकिल्ले सेवक लाभ', 'Fort Volunteer Benefits')} title={t('गडकिल्ले सेवक म्हणून काय मिळते?', 'What do you get as a fort volunteer?')} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {PERKS.map(p => (
              <div
                key={p.title}
                className="bg-white rounded-2xl p-6 border border-[#E8D5A3] shadow-sm hover:shadow-md transition-all text-center"
              >
                <div className="text-4xl mb-3">{p.icon}</div>
                <h4 className="font-serif font-bold text-[#1A1008] mb-2">{p.title}</h4>
                <p className="text-xs text-[#6E5945]">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-lg border border-[#E8D5A3] max-w-2xl mx-auto">
          {registeredUser ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#e8f5e9] text-[#2e7d32] flex items-center justify-center mx-auto">
                <CheckCircle2 size={38} />
              </div>
              <h2 className="font-serif text-3xl font-black text-[#1b5e20]">
                {t('स्वागत आहे, वारसा रक्षक! 🎊', 'Welcome, Heritage Defender! 🎊')}
              </h2>
              <p className="text-sm text-[#4A3B2C] max-w-md mx-auto">
                {t('धन्यवाद', 'Thank you')} <strong>{registeredUser.name}</strong>! {t('आपली गडकिल्ले सेवक नोंदणी डेटाबेसमध्ये यशस्वीरित्या जतन झाली आहे.', 'Your fort volunteer registration has been successfully saved in the database.')}
              </p>
              {registeredUser.certCode && (
                <div className="inline-block px-4 py-2 rounded-xl bg-[#F9F2E3] border border-[#E8D5A3] text-xs font-mono text-[#A84A20] font-bold">
                  {t('प्रमाणपत्र कोड:', 'Certificate Code:')} {registeredUser.certCode}
                </div>
              )}
              <div className="pt-4 flex items-center justify-center gap-4 flex-wrap">
                <Link
                  to="/certificate"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm btn-shimmer shadow-md"
                >
                  <Award size={16} /> {t('डिजिटल प्रमाणपत्र पहा', 'View Digital Certificate')}
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-[#E8D5A3] text-[#1A1008] font-bold text-sm hover:border-[#A84A20]"
                >
                  {t('आगामी मोहिमा पहा', 'View Upcoming Campaigns')} <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <h2 className="font-serif text-3xl font-bold text-[#1A1008] mb-2">
                  🏰 {t('गडकिल्ले सेवक नोंदणी अर्ज', 'Fort Volunteer Registration Form')}
                </h2>
                <p className="text-sm text-[#8F7A66]">
                  {t('खालील माहिती भरा आणि आमच्या वारसा संरक्षण परिवाराचा भाग बना.', 'Fill out the information below and become part of our heritage protection family.')}
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-xl bg-[#ffebee] border border-[#ef9a9a] text-[#b71c1c] text-xs flex items-center gap-2.5">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="vol-fullname" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                      {t('पूर्ण नाव *', 'Full Name *')}
                    </label>
                    <input
                      id="vol-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder={t('आपले पूर्ण नाव', 'Your Full Name')}
                      className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] focus:border-[#A84A20] focus:outline-none bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="vol-dob" className="block text-xs font-medium text-[#6E5945]">
                        {t('जन्मतारीख *', 'Date of Birth *')}
                      </label>
                      {calculatedAge !== null && (
                        <span className="text-[11px] font-bold text-[#A84A20] bg-[rgba(168,74,32,0.1)] px-2 py-0.5 rounded-md border border-[rgba(168,74,32,0.2)]">
                          🎂 {t('वय:', 'Age:')} {calculatedAge} {t('वर्षे', 'years')}
                        </span>
                      )}
                    </div>
                    <input
                      id="vol-dob"
                      type="date"
                      required
                      max={getTodayDateString()}
                      value={dateOfBirth}
                      onChange={e => handleDobChange(e.target.value)}
                      className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] focus:border-[#A84A20] focus:outline-none bg-white transition-colors"
                    />
                    <p className="mt-1 text-[10px] text-[#8F7A66]">
                      {t('जन्मतारीख निवडल्यावर वय आपोआप मोजले जाईल', 'Age will be calculated automatically upon selecting birth date')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="vol-phone" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                      {t('मोबाइल नंबर *', 'Mobile Number *')}
                    </label>
                    <input
                      id="vol-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] focus:border-[#A84A20] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="vol-email" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                      {t('ईमेल *', 'Email *')}
                    </label>
                    <input
                      id="vol-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] focus:border-[#A84A20] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="vol-district" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                      {t('जिल्हा', 'District')}
                    </label>
                    <select
                      id="vol-district"
                      value={district}
                      onChange={e => setDistrict(e.target.value)}
                      className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] bg-white focus:border-[#A84A20] focus:outline-none"
                    >
                      {[
                        t('अहिल्यानगर', 'Ahilyanagar'),
                        t('अकोला', 'Akola'),
                        t('अमरावती', 'Amravati'),
                        t('बीड', 'Beed'),
                        t('भंडारा', 'Bhandara'),
                        t('बुलढाणा', 'Buldhana'),
                        t('चंद्रपूर', 'Chandrapur'),
                        t('छत्रपती संभाजीनगर', 'Chhatrapati Sambhajinagar'),
                        t('धाराशिव', 'Dharashiv'),
                        t('धुळे', 'Dhule'),
                        t('गडचिरोली', 'Gadchiroli'),
                        t('गोंदिया', 'Gondia'),
                        t('हिंगोली', 'Hingoli'),
                        t('जळगाव', 'Jalgaon'),
                        t('जालना', 'Jalna'),
                        t('कोल्हापूर', 'Kolhapur'),
                        t('लातूर', 'Latur'),
                        t('मुंबई शहर', 'Mumbai City'),
                        t('मुंबई उपनगर', 'Mumbai Suburban'),
                        t('नागपूर', 'Nagpur'),
                        t('नांदेड', 'Nanded'),
                        t('नंदुरबार', 'Nandurbar'),
                        t('नाशिक', 'Nashik'),
                        t('पालघर', 'Palghar'),
                        t('परभणी', 'Parbhani'),
                        t('पुणे', 'Pune'),
                        t('रायगड', 'Raigad'),
                        t('रत्नागिरी', 'Ratnagiri'),
                        t('सांगली', 'Sangli'),
                        t('सातारा', 'Satara'),
                        t('सिंधुदुर्ग', 'Sindhudurg'),
                        t('सोलापूर', 'Solapur'),
                        t('ठाणे', 'Thane'),
                        t('वाशिम', 'Washim'),
                        t('यवतमाळ', 'Yavatmal'),
                        t('इतर', 'Other'),
                      ].map(d => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="vol-occ" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                      {t('व्यवसाय / शिक्षण *', 'Occupation / Education *')}
                    </label>
                    <input
                      id="vol-occ"
                      type="text"
                      required
                      maxLength={150}
                      value={occupation}
                      onChange={e => setOccupation(e.target.value)}
                      placeholder={t('उदा. नोकरी / व्यवसाय / विद्यार्थी', 'e.g. Job / Business / Student')}
                      className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] focus:border-[#A84A20] focus:outline-none bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E5945] mb-2">
                    {t('आपल्या आवडीचे क्षेत्र निवडा', 'Select your areas of interest')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {INTERESTS.map(item => {
                      const active = selectedInterests.includes(item.id);
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => toggleInterest(item.id)}
                          className={`px-3.5 py-2 rounded-full text-xs font-semibold border-2 transition-all ${
                            active
                              ? 'border-[#A84A20] bg-[rgba(168,74,32,0.1)] text-[#A84A20]'
                              : 'border-[#E8D5A3] text-[#6E5945] hover:border-[#A84A20]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="vol-exp" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                    {t('संवर्धन अनुभव', 'Conservation Experience')}
                  </label>
                  <select
                    id="vol-exp"
                    value={conservationExperience}
                    onChange={e => setConservationExperience(e.target.value)}
                    className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] bg-white focus:border-[#A84A20] focus:outline-none"
                  >
                    <option>{t('नवशिके (पहिल्यांदाच)', 'Beginner')}</option>
                    <option>{t('साधारण (काही ट्रेक केले)', 'Intermediate')}</option>
                    <option>{t('अनुभवी (नियमित)', 'Experienced')}</option>
                    <option>{t('तज्ञ (कठीण ट्रेक)', 'Expert')}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="vol-about" className="block text-xs font-medium text-[#6E5945] mb-1.5">
                    {t('थोडक्यात परिचय', 'Brief Introduction')}
                  </label>
                  <textarea
                    id="vol-about"
                    rows={3}
                    value={about}
                    onChange={e => setAbout(e.target.value)}
                    placeholder={t('आपण गडकिल्ले संवर्धनात का सामील होऊ इच्छिता?', 'Why do you want to join fort conservation?')}
                    className="w-full border-2 border-[#E8D5A3] rounded-xl px-4 py-3 text-sm text-[#1A1008] focus:border-[#A84A20] focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-xl font-bold text-white btn-shimmer text-sm shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> {t('नोंदणी होत आहे...', 'Registering...')}
                    </>
                  ) : (
                    `🤝 ${t('गडकिल्ले सेवक म्हणून नोंदणी करा', 'Register as a Volunteer')}`
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
