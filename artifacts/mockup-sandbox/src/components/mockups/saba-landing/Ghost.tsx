import React from 'react';
import { 
  Package, 
  CreditCard, 
  Users, 
  ArrowRight,
  Star,
  CheckCircle2,
  TrendingUp,
  Wallet
} from 'lucide-react';

export default function Ghost() {
  const tokens = {
    bg: '#0C0C10',
    surface: 'rgba(255,255,255,0.04)',
    surfaceSolid: '#141418',
    border: 'rgba(255,255,255,0.08)',
    borderGlass: 'rgba(255,255,255,0.12)',
    textPrimary: '#F8F8F2',
    textSecondary: 'rgba(248,248,242,0.5)',
    textTertiary: 'rgba(248,248,242,0.28)',
    accent: '#10B981',
    accentDim: 'rgba(16,185,129,0.15)',
    font: "'Space Grotesk', 'Inter', sans-serif"
  };

  const glassMixin = {
    background: tokens.surface,
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  };

  const buttonPrimary = {
    backgroundColor: tokens.accent,
    color: '#000000',
    fontWeight: 600,
    borderRadius: '4px',
    border: 'none',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'opacity 0.2s ease',
  };

  return (
    <div style={{ 
      fontFamily: tokens.font, 
      background: tokens.bg, 
      color: tokens.textPrimary, 
      minHeight: '100vh', 
      position: 'relative', 
      overflow: 'hidden',
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
    }}>
      {/* Background Blobs */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        right: '-5%',
        width: '700px',
        height: '700px',
        borderRadius: '50%',
        background: 'rgba(16,185,129,0.06)',
        filter: 'blur(120px)',
        zIndex: 0,
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-10%',
        left: '-10%',
        width: '500px',
        height: '500px',
        borderRadius: '50%',
        background: 'rgba(16,185,129,0.04)',
        filter: 'blur(100px)',
        zIndex: 0,
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        top: '30%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'rgba(255,255,255,0.02)',
        filter: 'blur(80px)',
        zIndex: 0,
        pointerEvents: 'none'
      }} />

      {/* Nav */}
      <nav style={{
        height: '64px',
        background: 'rgba(12,12,16,0.8)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        padding: '0 5%',
        justifyContent: 'space-between'
      }}>
        {/* Logo */}
        <div style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '1px', display: 'flex', alignItems: 'center' }}>
          SAB
          <span style={{ position: 'relative' }}>
            A
            <span style={{ 
              position: 'absolute', 
              bottom: '2px', 
              right: '-4px', 
              width: '4px', 
              height: '4px', 
              backgroundColor: tokens.accent, 
              borderRadius: '50%' 
            }} />
          </span>
        </div>

        {/* Links */}
        <div style={{ display: 'none' }} className="md:flex gap-8">
          {['Discover', 'Pricing', 'Creators', 'Resources'].map((item) => (
            <a key={item} href={`#${item.toLowerCase()}`} style={{
              color: tokens.textSecondary,
              fontSize: '14px',
              textDecoration: 'none',
              transition: 'color 0.2s'
            }} className="hover:text-white">
              {item}
            </a>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <button style={{
            background: 'transparent',
            border: 'none',
            color: tokens.textSecondary,
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            padding: 0
          }} className="hover:text-white transition-colors">
            Sign in
          </button>
          <button style={{
            ...buttonPrimary,
            height: '32px',
            padding: '0 16px',
            fontSize: '13px',
          }} className="hover:opacity-90">
            Get started
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main style={{ position: 'relative', zIndex: 10, paddingTop: '120px', paddingBottom: '80px', maxWidth: '1200px', margin: '0 auto', paddingLeft: '5%', paddingRight: '5%' }}>
        
        {/* Hero Section */}
        <section className="flex flex-col lg:flex-row items-center justify-between gap-16 mb-32">
          {/* Left Column */}
          <div style={{ width: '100%' }} className="lg:w-[55%] flex flex-col items-start text-left">
            <span style={{ 
              color: tokens.accent, 
              fontSize: '10px', 
              textTransform: 'uppercase', 
              letterSpacing: '0.15em', 
              fontWeight: 600,
              marginBottom: '16px',
              display: 'inline-block'
            }}>
              Ethiopia's Creator Economy
            </span>
            <h1 style={{ 
              fontSize: '56px', 
              fontWeight: 800, 
              lineHeight: 1.1, 
              marginBottom: '24px',
              letterSpacing: '-1px'
            }}>
              Monetize your craft, <br/>
              on your terms.
            </h1>
            <p style={{
              color: tokens.textSecondary,
              fontSize: '16px',
              lineHeight: 1.6,
              maxWidth: '48ch',
              marginBottom: '40px'
            }}>
              The premium platform for Ethiopian creators to sell digital products, courses, and services. Accept payments via Telebirr and CBE instantly.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-12">
              <button style={{
                ...buttonPrimary,
                height: '44px',
                padding: '0 28px',
                fontSize: '15px',
              }} className="hover:opacity-90">
                Start for free
              </button>
              <button style={{
                ...glassMixin,
                height: '44px',
                padding: '0 28px',
                fontSize: '15px',
                color: tokens.accent,
                fontWeight: 600,
                borderRadius: '4px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'background 0.2s'
              }} className="hover:bg-white/5">
                Browse creators <ArrowRight size={16} />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex -space-x-3">
                {[
                  'linear-gradient(135deg, #10B981, #047857)',
                  'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                  'linear-gradient(135deg, #F59E0B, #B45309)'
                ].map((bg, i) => (
                  <div key={i} style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: bg,
                    border: `2px solid ${tokens.bg}`,
                    position: 'relative',
                    zIndex: 3 - i
                  }} />
                ))}
              </div>
              <span style={{ color: tokens.textSecondary, fontSize: '13px' }}>
                Join <strong style={{ color: tokens.textPrimary, fontWeight: 600 }}>2,400+</strong> creators building in Ethiopia
              </span>
            </div>
          </div>

          {/* Right Column - Profile Mockup */}
          <div style={{ width: '100%' }} className="lg:w-[45%] flex justify-center lg:justify-end">
            <div style={{
              ...glassMixin,
              borderRadius: '8px',
              width: '100%',
              maxWidth: '400px',
              padding: '24px',
              boxShadow: '0 32px 80px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.08), 0 0 60px rgba(16,185,129,0.05)',
            }}>
              {/* Profile Header */}
              <div className="flex flex-col items-center mb-8">
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
                  marginBottom: '16px',
                  border: '2px solid rgba(255,255,255,0.1)'
                }} />
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>Nahom Bekele</h3>
                <p style={{ color: tokens.textSecondary, fontSize: '14px', marginBottom: '12px' }}>UI/UX Designer & Educator</p>
                <div style={{
                  background: 'rgba(255,255,255,0.06)',
                  padding: '4px 12px',
                  borderRadius: '100px',
                  fontSize: '12px',
                  color: tokens.textPrimary,
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Users size={12} style={{ color: tokens.textSecondary }} />
                  12.4K Followers
                </div>
              </div>

              {/* Products */}
              <div className="flex flex-col gap-3">
                {[
                  { title: 'Saba UI Kit Pro', price: 'ETB 1,500', rating: '4.9', color: '#10B981' },
                  { title: 'Figma Mastery Course', price: 'ETB 3,200', rating: '5.0', color: '#8B5CF6' },
                  { title: '1-on-1 Mentorship', price: 'ETB 2,000/hr', rating: '4.8', color: '#F59E0B' }
                ].map((prod, i) => (
                  <div key={i} style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.05)',
                    borderRadius: '6px',
                    padding: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    transition: 'background 0.2s',
                    cursor: 'pointer'
                  }} className="hover:bg-white/5">
                    <div style={{ width: '40px', height: '40px', borderRadius: '4px', background: `${prod.color}20`, border: `1px solid ${prod.color}40` }} />
                    <div className="flex-1">
                      <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '2px' }}>{prod.title}</h4>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: '12px', color: tokens.accent, fontWeight: 500 }}>{prod.price}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: tokens.textSecondary }}>
                      <Star size={12} fill={tokens.textSecondary} color={tokens.textSecondary} />
                      {prod.rating}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mb-32">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Package size={20} color={tokens.accent} />,
                title: 'Sell anything digital',
                desc: 'Upload files, setup courses, or offer services. Subscriptions and one-time payments supported natively.'
              },
              {
                icon: <CreditCard size={20} color={tokens.accent} />,
                title: 'Get paid in ETB',
                desc: 'Seamless integration with Telebirr and CBE. Funds go directly to your account instantly with zero holding periods.'
              },
              {
                icon: <TrendingUp size={20} color={tokens.accent} />,
                title: 'Grow your audience',
                desc: 'Built-in follows, email updates, and notifications. Own your audience and build a sustainable business.'
              }
            ].map((feat, i) => (
              <div key={i} style={{
                ...glassMixin,
                borderRadius: '8px',
                padding: '32px',
                display: 'flex',
                flexDirection: 'column',
              }} className="flex flex-col items-start text-left">
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  background: tokens.accentDim,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px'
                }}>
                  {feat.icon}
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>{feat.title}</h3>
                <p style={{ fontSize: '14px', color: tokens.textSecondary, lineHeight: 1.6 }}>{feat.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Stats Bar */}
        <section style={{
          ...glassMixin,
          borderRadius: '8px',
          padding: '40px',
          marginBottom: '32px'
        }} className="mb-32">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-4 text-center">
            {[
              { value: '2,400+', label: 'Active creators' },
              { value: '18,000+', label: 'Digital products' },
              { value: 'ETB 4.2M', label: 'Total earned' },
              { value: '< 24h', label: 'Average payout' }
            ].map((stat, i) => (
              <div key={i} className="flex flex-col items-center">
                <div style={{ 
                  fontSize: '32px', 
                  fontWeight: 700, 
                  color: tokens.accent,
                  marginBottom: '8px',
                  letterSpacing: '-0.5px'
                }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: '12px', color: tokens.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials */}
        <section className="mb-32">
          <h2 style={{ fontSize: '24px', fontWeight: 700, textAlign: 'center', marginBottom: '40px' }}>Loved by Ethiopian creators</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                quote: "SABA changed how I sell my UI kits. Telebirr integration is seamless, and my buyers love the checkout experience.",
                name: "Dawit T.",
                role: "UI/UX Designer",
                color: "#10B981"
              },
              {
                quote: "I used to struggle with payment collection for my online courses. Now, everything is automated and I get paid instantly.",
                name: "Meron A.",
                role: "Educator",
                color: "#8B5CF6"
              },
              {
                quote: "The easiest way to sell my beats to local artists. Zero hassle, just pure focus on making music.",
                name: "Yonatan M.",
                role: "Music Producer",
                color: "#F59E0B"
              }
            ].map((test, i) => (
              <div key={i} style={{
                ...glassMixin,
                borderRadius: '8px',
                padding: '32px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <p style={{ fontSize: '15px', fontStyle: 'italic', lineHeight: 1.6, marginBottom: '24px' }}>
                  "{test.quote}"
                </p>
                <div className="flex items-center gap-3">
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: `linear-gradient(135deg, ${test.color}, ${tokens.bg})` }} />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: tokens.textPrimary }}>{test.name}</div>
                    <div style={{ fontSize: '12px', color: tokens.textSecondary }}>{test.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section style={{ display: 'flex', justifyContent: 'center', marginBottom: '64px' }}>
          <div style={{
            ...glassMixin,
            borderRadius: '8px',
            padding: '48px',
            textAlign: 'center',
            maxWidth: '600px',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}>
            <h2 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '16px', letterSpacing: '-0.5px' }}>
              Ready to start earning?
            </h2>
            <p style={{ fontSize: '16px', color: tokens.textSecondary, marginBottom: '32px', maxWidth: '40ch' }}>
              Join thousands of creators turning their passion into profit on SABA. Setup takes less than 5 minutes.
            </p>
            <button style={{
              ...buttonPrimary,
              height: '48px',
              padding: '0 32px',
              fontSize: '15px',
              marginBottom: '16px'
            }} className="hover:opacity-90">
              Create your account
            </button>
            <p style={{ fontSize: '13px', color: tokens.textTertiary }}>
              Free to join · No monthly fees
            </p>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '64px 5% 32px',
        position: 'relative',
        zIndex: 10,
        background: 'rgba(12,12,16,0.6)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16 text-left">
            <div className="col-span-2 md:col-span-1 flex flex-col gap-4">
              <div style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '1px', display: 'flex', alignItems: 'center' }}>
                SAB
                <span style={{ position: 'relative' }}>
                  A
                  <span style={{ 
                    position: 'absolute', 
                    bottom: '2px', 
                    right: '-4px', 
                    width: '4px', 
                    height: '4px', 
                    backgroundColor: tokens.accent, 
                    borderRadius: '50%' 
                  }} />
                </span>
              </div>
              <p style={{ fontSize: '14px', color: tokens.textSecondary, lineHeight: 1.6, maxWidth: '24ch' }}>
                Empowering Ethiopian creators to build, sell, and grow their digital businesses.
              </p>
            </div>
            
            <div className="flex flex-col gap-3">
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: tokens.textPrimary, marginBottom: '8px' }}>Product</h4>
              {['Storefronts', 'Memberships', 'Payments', 'Pricing'].map(link => (
                <a key={link} href="#" style={{ fontSize: '14px', color: tokens.textSecondary, textDecoration: 'none' }} className="hover:text-white transition-colors">{link}</a>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: tokens.textPrimary, marginBottom: '8px' }}>Resources</h4>
              {['Creator Guide', 'Help Center', 'Blog', 'API Docs'].map(link => (
                <a key={link} href="#" style={{ fontSize: '14px', color: tokens.textSecondary, textDecoration: 'none' }} className="hover:text-white transition-colors">{link}</a>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: tokens.textPrimary, marginBottom: '8px' }}>Company</h4>
              {['About', 'Careers', 'Contact', 'Brand Kit'].map(link => (
                <a key={link} href="#" style={{ fontSize: '14px', color: tokens.textSecondary, textDecoration: 'none' }} className="hover:text-white transition-colors">{link}</a>
              ))}
            </div>
          </div>

          <div style={{ 
            display: 'flex', 
            flexDirection: 'row', 
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            paddingTop: '32px',
            fontSize: '13px',
            color: tokens.textTertiary
          }}>
            <div>© 2025 SABA · Made in Addis Ababa 🇪🇹</div>
            <div style={{ display: 'flex', gap: '24px' }}>
              <a href="#" style={{ color: 'inherit', textDecoration: 'none' }} className="hover:text-white transition-colors">Terms</a>
              <a href="#" style={{ color: 'inherit', textDecoration: 'none' }} className="hover:text-white transition-colors">Privacy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
