import React from 'react';
import { DownloadCloud, CreditCard, ShieldCheck, ArrowRight, Music, PenTool, Camera, Code, BookOpen, Layers, Monitor, Type } from 'lucide-react';

const TOKENS = {
  background: '#0A0A0A',
  surface: '#111111',
  border: 'rgba(255,255,255,0.06)',
  textPrimary: '#F2F2F2',
  textSecondary: 'rgba(242,242,242,0.5)',
  textTertiary: 'rgba(242,242,242,0.3)',
  accent: '#5E6AD2',
  accentHover: '#6B78E5'
};

const CATEGORIES = [
  { name: 'Audio & Music', icon: <Music size={12} />, color: '#E57373' },
  { name: 'Design Assets', icon: <PenTool size={12} />, color: '#64B5F6' },
  { name: 'Photography', icon: <Camera size={12} />, color: '#81C784' },
  { name: 'Templates', icon: <Layers size={12} />, color: '#FFB74D' },
  { name: 'Code Snippets', icon: <Code size={12} />, color: '#BA68C8' },
  { name: 'Courses', icon: <BookOpen size={12} />, color: '#4DB6AC' },
  { name: 'UI Kits', icon: <Monitor size={12} />, color: '#90A4AE' },
  { name: 'Fonts', icon: <Type size={12} />, color: '#DCE775' },
];

const MOCK_PRODUCTS = [
  { title: 'Ethio-Jazz Sample Pack Vol. 1', creator: 'Yonas B', price: '1,200 ETB', thumbBg: 'linear-gradient(135deg, #2a2a2a, #1a1a1a)', color: '#E57373' },
  { title: 'Addis UI Kit - Figma', creator: 'Hana T', price: '2,500 ETB', thumbBg: 'linear-gradient(135deg, #1e293b, #0f172a)', color: '#64B5F6' },
  { title: 'Danakil Presets', creator: 'Kalkidan M', price: '850 ETB', thumbBg: 'linear-gradient(135deg, #3f2c1d, #2d1c10)', color: '#81C784' },
  { title: 'Amharic Font Bundle', creator: 'Amanuel D', price: '1,500 ETB', thumbBg: 'linear-gradient(135deg, #1d3330, #0f201d)', color: '#DCE775' },
  { title: 'React Native Boilerplate', creator: 'Surafel Z', price: '3,000 ETB', thumbBg: 'linear-gradient(135deg, #2b1f3d, #1a1126)', color: '#BA68C8' },
  { title: 'Brand Guidelines Template', creator: 'Hana T', price: '950 ETB', thumbBg: 'linear-gradient(135deg, #3c3b22, #262512)', color: '#FFB74D' },
];

export default function Monolith() {
  return (
    <div className="w-full relative antialiased selection:bg-[#5E6AD2] selection:text-white" style={{ fontFamily: "'Inter', sans-serif", background: TOKENS.background, color: TOKENS.textPrimary, minHeight: '100vh', overflowX: 'hidden' }}>
      
      {/* 1. Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 h-[64px] flex items-center justify-between px-6 lg:px-12 backdrop-blur-md" style={{ background: 'rgba(10,10,10,0.8)', borderBottom: `1px solid ${TOKENS.border}` }}>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 flex items-center justify-center font-bold text-[11px]" style={{ background: TOKENS.surface, color: TOKENS.textPrimary, border: `1px solid ${TOKENS.border}`, borderRadius: '2px' }}>
            S
          </div>
          <span className="font-semibold text-[14px] tracking-tight text-white">SABA</span>
        </div>
        
        <div className="hidden md:flex items-center gap-8 text-[13px] font-medium" style={{ color: TOKENS.textSecondary }}>
          <a href="#" className="hover:text-white transition-colors duration-200">Product</a>
          <a href="#" className="hover:text-white transition-colors duration-200">Explore</a>
          <a href="#" className="hover:text-white transition-colors duration-200">Creators</a>
          <a href="#" className="hover:text-white transition-colors duration-200">Pricing</a>
        </div>

        <div className="flex items-center gap-5">
          <button className="text-[12px] font-medium transition-colors hover:text-white" style={{ color: TOKENS.textSecondary }}>Log in</button>
          <button className="h-[32px] px-3 text-[11px] font-medium transition-colors" style={{ background: TOKENS.accent, color: '#fff', borderRadius: '2px' }}
            onMouseOver={(e) => e.currentTarget.style.background = TOKENS.accentHover}
            onMouseOut={(e) => e.currentTarget.style.background = TOKENS.accent}
          >
            Sign up
          </button>
        </div>
      </nav>

      {/* 2. Hero */}
      <header className="relative pt-[64px] min-h-screen flex items-center">
        <div className="max-w-[1440px] w-full mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          {/* Left: Copy */}
          <div className="max-w-xl z-10">
            <div className="text-[10px] font-medium uppercase tracking-[0.15em] mb-6" style={{ color: TOKENS.textTertiary }}>
              Ethiopian Creator Marketplace
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.1] tracking-[-0.02em] mb-6 text-white text-balance">
              Monetize your craft.<br/>Built for Ethiopia.
            </h1>
            <p className="text-[15px] leading-[1.6] mb-10 max-w-[45ch]" style={{ color: TOKENS.textSecondary }}>
              The high-performance platform for Ethiopian musicians, designers, educators, and developers to sell digital products.
            </p>
            
            <div className="flex items-center gap-4 mb-8">
              <button className="h-[36px] px-5 text-[13px] font-medium transition-colors" style={{ background: TOKENS.accent, color: '#fff', borderRadius: '2px' }}
                onMouseOver={(e) => e.currentTarget.style.background = TOKENS.accentHover}
                onMouseOut={(e) => e.currentTarget.style.background = TOKENS.accent}
              >
                Start exploring
              </button>
              <button className="h-[36px] px-5 text-[13px] font-medium transition-colors hover:text-white" style={{ background: 'transparent', color: TOKENS.textSecondary, border: `1px solid ${TOKENS.border}`, borderRadius: '2px' }}>
                Become a creator
              </button>
            </div>
            
            <div className="text-[11px] flex items-center gap-3 font-medium" style={{ color: TOKENS.textTertiary }}>
              <span>2,400+ creators</span>
              <span className="w-1 h-1 rounded-full" style={{ background: TOKENS.border }}></span>
              <span>18,000+ products</span>
              <span className="w-1 h-1 rounded-full" style={{ background: TOKENS.border }}></span>
              <span>ETB 4.2M earned</span>
            </div>
          </div>

          {/* Right: Mockup Panel */}
          <div className="relative w-full aspect-square md:aspect-auto md:h-[600px] flex items-center justify-center perspective-[1000px] select-none pointer-events-none mt-12 lg:mt-0">
            <div 
              className="absolute right-0 top-1/2 -translate-y-1/2 w-[800px] h-[540px] shadow-2xl overflow-hidden flex"
              style={{ 
                background: TOKENS.surface, 
                border: `1px solid ${TOKENS.border}`, 
                borderRadius: '4px',
                transform: 'perspective(1000px) rotateY(-4deg) rotateX(2deg)',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255,255,255,0.02)'
              }}
            >
              {/* Sidebar */}
              <div className="w-[200px] flex-shrink-0 border-r flex flex-col" style={{ borderColor: TOKENS.border, background: '#0a0a0a' }}>
                <div className="h-[48px] px-4 flex items-center border-b text-[11px] font-semibold tracking-wider text-white uppercase" style={{ borderColor: TOKENS.border }}>
                  Discover
                </div>
                <div className="p-3 flex flex-col gap-1">
                  {CATEGORIES.map((cat, i) => (
                    <div key={i} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-[2px]" style={{ background: i === 0 ? 'rgba(255,255,255,0.04)' : 'transparent', color: i === 0 ? '#fff' : TOKENS.textSecondary }}>
                      <div style={{ color: cat.color }}>{cat.icon}</div>
                      <span className="text-[12px] font-medium">{cat.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Main Area */}
              <div className="flex-1 flex flex-col relative bg-[#111111]">
                <div className="h-[48px] px-6 flex items-center border-b justify-between" style={{ borderColor: TOKENS.border }}>
                  <div className="text-[13px] font-medium text-white">Trending in Audio & Music</div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border border-dashed border-white/20"></div>
                    <div className="w-4 h-4 rounded-full border border-dashed border-white/20"></div>
                  </div>
                </div>
                
                <div className="p-6 grid grid-cols-2 gap-4 overflow-hidden relative">
                  {MOCK_PRODUCTS.map((prod, i) => (
                    <div key={i} className="flex flex-col border rounded-[3px] overflow-hidden" style={{ borderColor: TOKENS.border, background: '#1a1a1a' }}>
                      <div className="h-[120px] relative w-full border-b" style={{ background: prod.thumbBg, borderColor: TOKENS.border }}>
                        <div className="absolute top-3 left-3 w-5 h-5 rounded-full flex items-center justify-center bg-black/40 backdrop-blur-sm border border-white/10">
                          <Music size={10} color={prod.color} />
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-[12px] font-semibold text-white truncate mb-1">{prod.title}</div>
                        <div className="text-[11px] mb-2" style={{ color: TOKENS.textSecondary }}>{prod.creator}</div>
                        <div className="text-[12px] font-medium" style={{ color: TOKENS.textPrimary }}>{prod.price}</div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Bottom fade */}
                  <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none" style={{ background: 'linear-gradient(to top, #111111 10%, transparent 100%)' }}></div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </header>

      {/* 3. Features strip */}
      <section className="border-y" style={{ borderColor: TOKENS.border, background: '#0c0c0c' }}>
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x" style={{ borderColor: TOKENS.border }}>
          
          <div className="py-12 md:pr-12">
            <DownloadCloud size={20} color={TOKENS.accent} className="mb-5" strokeWidth={2} />
            <h3 className="text-[15px] font-semibold text-white mb-2">Instant delivery</h3>
            <p className="text-[13px] leading-relaxed" style={{ color: TOKENS.textSecondary }}>
              Digital files, license keys, and links are added directly to your secure library immediately after purchase.
            </p>
          </div>
          
          <div className="py-12 md:px-12">
            <CreditCard size={20} color={TOKENS.accent} className="mb-5" strokeWidth={2} />
            <h3 className="text-[15px] font-semibold text-white mb-2">Ethiopian payment</h3>
            <p className="text-[13px] leading-relaxed" style={{ color: TOKENS.textSecondary }}>
              Seamless integration with Telebirr and CBE Birr. No international credit cards required to buy or sell.
            </p>
          </div>
          
          <div className="py-12 md:pl-12">
            <ShieldCheck size={20} color={TOKENS.accent} className="mb-5" strokeWidth={2} />
            <h3 className="text-[15px] font-semibold text-white mb-2">Verified creators</h3>
            <p className="text-[13px] leading-relaxed" style={{ color: TOKENS.textSecondary }}>
              Every seller on the platform is identity-verified. Buy with confidence from real local professionals.
            </p>
          </div>

        </div>
      </section>

      {/* 4. Creator spotlight */}
      <section className="py-24 max-w-[1440px] mx-auto px-6 lg:px-12">
        <div className="flex items-end justify-between mb-12">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.15em] mb-3" style={{ color: TOKENS.textTertiary }}>
              Creator Spotlight
            </div>
            <h2 className="text-2xl font-semibold text-white tracking-tight">Top sellers this week</h2>
          </div>
          <a href="#" className="hidden sm:flex text-[13px] font-medium hover:text-white transition-colors items-center gap-1" style={{ color: TOKENS.textSecondary }}>
            View leaderboard <ArrowRight size={14} />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {[
            { name: 'Yonas B', tag: 'Music Production', count: '14 products', followers: '1.2k followers', color: '#E57373', init: 'YB' },
            { name: 'Hana T', tag: 'Brand Design', count: '8 products', followers: '3.4k followers', color: '#64B5F6', init: 'HT' },
            { name: 'Kalkidan M', tag: 'Photography', count: '24 products', followers: '890 followers', color: '#81C784', init: 'KM' }
          ].map((creator, i) => (
            <div key={i} className="p-6 flex flex-col items-center text-center border transition-colors hover:bg-white/[0.02]" style={{ borderColor: TOKENS.border, background: TOKENS.surface, borderRadius: '3px' }}>
              <div className="w-16 h-16 rounded-full mb-4 flex items-center justify-center text-lg font-semibold text-white shadow-inner" style={{ background: creator.color }}>
                {creator.init}
              </div>
              <h3 className="text-[15px] font-semibold text-white mb-1">{creator.name}</h3>
              <div className="text-[13px] mb-4" style={{ color: TOKENS.textSecondary }}>{creator.tag}</div>
              
              <div className="flex items-center gap-3 text-[11px] mb-6 font-medium" style={{ color: TOKENS.textTertiary }}>
                <span>{creator.count}</span>
                <span className="w-[3px] h-[3px] rounded-full" style={{ background: TOKENS.border }}></span>
                <span>{creator.followers}</span>
              </div>

              <button className="w-full h-[28px] text-[12px] font-medium transition-colors hover:text-white" style={{ background: 'transparent', color: TOKENS.textSecondary, border: `1px solid ${TOKENS.border}`, borderRadius: '2px' }}>
                Follow
              </button>
            </div>
          ))}

        </div>
      </section>

      {/* 5. CTA section */}
      <section className="border-t py-20" style={{ borderColor: TOKENS.border, background: '#0c0c0c' }}>
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <h2 className="text-2xl font-semibold text-white mb-2 tracking-tight">Ready to earn from your craft?</h2>
            <p className="text-[14px] max-w-md" style={{ color: TOKENS.textSecondary }}>
              Join hundreds of Ethiopian creators building independent income streams. Start selling in minutes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <button className="h-[36px] px-6 text-[13px] font-medium transition-colors" style={{ background: TOKENS.accent, color: '#fff', borderRadius: '2px' }}
                onMouseOver={(e) => e.currentTarget.style.background = TOKENS.accentHover}
                onMouseOut={(e) => e.currentTarget.style.background = TOKENS.accent}
              >
              Sign up free
            </button>
            <a href="#" className="text-[13px] font-medium hover:text-white transition-colors flex items-center gap-1" style={{ color: TOKENS.textSecondary }}>
              or browse the marketplace <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* 6. Footer */}
      <footer className="border-t pb-12 pt-16" style={{ borderColor: TOKENS.border, background: TOKENS.background }}>
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-4 h-4 flex items-center justify-center font-bold text-[9px]" style={{ background: TOKENS.surface, color: TOKENS.textPrimary, border: `1px solid ${TOKENS.border}`, borderRadius: '2px' }}>
                  S
                </div>
                <span className="font-semibold text-[13px] tracking-tight text-white">SABA</span>
              </div>
              <p className="text-[12px] leading-relaxed max-w-[200px]" style={{ color: TOKENS.textSecondary }}>
                The high-performance marketplace for Ethiopia's creative economy.
              </p>
            </div>
            
            <div>
              <div className="text-[12px] font-semibold text-white mb-4">Platform</div>
              <ul className="space-y-2.5 text-[12px] font-medium flex flex-col" style={{ color: TOKENS.textSecondary }}>
                <li><a href="#" className="hover:text-white transition-colors">Product</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Explore</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Services</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Library</a></li>
              </ul>
            </div>
            
            <div>
              <div className="text-[12px] font-semibold text-white mb-4">Creators</div>
              <ul className="space-y-2.5 text-[12px] font-medium flex flex-col" style={{ color: TOKENS.textSecondary }}>
                <li><a href="#" className="hover:text-white transition-colors">Discover</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Become a Creator</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Verification</a></li>
              </ul>
            </div>
            
            <div>
              <div className="text-[12px] font-semibold text-white mb-4">Company</div>
              <ul className="space-y-2.5 text-[12px] font-medium flex flex-col" style={{ color: TOKENS.textSecondary }}>
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-medium" style={{ borderColor: TOKENS.border, color: TOKENS.textTertiary }}>
            <div>&copy; {new Date().getFullYear()} Saba Inc. All rights reserved.</div>
            <div>Built in Ethiopia 🇪🇹</div>
          </div>
          
        </div>
      </footer>

    </div>
  );
}
