import React from 'react';

export default function Depth() {
  const styles = `
    @keyframes marquee {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    .animate-marquee {
      display: flex;
      width: 200%;
      animation: marquee 30s linear infinite;
    }
    .text-gradient {
      background: linear-gradient(135deg, #A78BFA, #7C3AED);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .bg-gradient-btn {
      background: linear-gradient(135deg, #7C3AED, #5E6AD2);
    }
    .glow-box {
      box-shadow: 0 0 60px rgba(124, 58, 237, 0.1);
    }
  `;

  return (
    <div style={{ fontFamily: "'Geist', 'Inter', sans-serif", background: '#07070F', color: '#EEEEFF', minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      
      {/* Background Blobs */}
      <div style={{ position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)', width: '800px', height: '800px', background: 'radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%)', filter: 'blur(100px)', zIndex: 0, pointerEvents: 'none' }}></div>
      <div style={{ position: 'absolute', bottom: '10%', left: '-10%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(79,70,229,0.08) 0%, transparent 70%)', filter: 'blur(120px)', zIndex: 0, pointerEvents: 'none' }}></div>
      <div style={{ position: 'absolute', top: '40%', right: '-5%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(167,139,250,0.05) 0%, transparent 70%)', filter: 'blur(80px)', zIndex: 0, pointerEvents: 'none' }}></div>

      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 h-[60px] flex items-center justify-between px-6 z-50 border-b backdrop-blur-md" style={{ background: 'rgba(7,7,15,0.85)', borderColor: 'rgba(124,58,237,0.15)' }}>
        <div className="font-bold text-xl tracking-tight text-gradient">SABA</div>
        
        <div className="hidden md:flex items-center gap-8 text-[13px] font-medium" style={{ color: 'rgba(238,238,255,0.55)' }}>
          <a href="#" className="hover:text-white transition-colors">Features</a>
          <a href="#" className="hover:text-white transition-colors">Marketplace</a>
          <a href="#" className="hover:text-white transition-colors">Pricing</a>
          <a href="#" className="hover:text-white transition-colors">Showcase</a>
          <a href="#" className="hover:text-white transition-colors">Changelog</a>
        </div>
        
        <div className="flex items-center gap-5 text-[13px] font-medium">
          <a href="#" className="hover:text-white transition-colors hidden sm:inline-block" style={{ color: 'rgba(238,238,255,0.55)' }}>Log in</a>
          <button className="bg-gradient-btn text-white px-4 py-0 rounded-[2px] h-[32px] flex items-center justify-center transition-opacity hover:opacity-90">
            Get started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className="relative z-10 flex flex-col items-center text-center pt-40 pb-20 px-6 min-h-screen">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border mb-8" style={{ borderColor: 'rgba(124,58,237,0.3)', background: 'rgba(124,58,237,0.05)', boxShadow: '0 0 10px rgba(124,58,237,0.1)' }}>
          <span className="text-xs font-medium" style={{ color: '#A78BFA' }}>New</span>
          <span className="text-xs" style={{ color: 'rgba(238,238,255,0.7)' }}>Ethiopian payments now instant &rarr;</span>
        </div>
        
        <h1 className="font-extrabold tracking-tight mb-6" style={{ fontSize: 'clamp(48px, 6vw, 80px)', lineHeight: 1.1 }}>
          The marketplace for <br />
          <span className="text-gradient">Ethiopia's digital economy.</span>
        </h1>
        
        <p className="mb-10 text-base max-w-[40ch]" style={{ color: 'rgba(238,238,255,0.55)' }}>
          Sell music, design assets, and courses directly to your audience. Get paid instantly via Telebirr and CBE.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-16 w-full sm:w-auto">
          <button className="bg-gradient-btn text-white px-8 py-0 rounded-[2px] font-medium text-sm h-[44px] flex items-center justify-center transition-opacity hover:opacity-90 w-full sm:w-auto">
            Start selling now
          </button>
          <button className="px-8 py-0 rounded-[2px] font-medium text-sm h-[44px] flex items-center justify-center border transition-colors hover:bg-[rgba(124,58,237,0.1)] w-full sm:w-auto" style={{ borderColor: 'rgba(124,58,237,0.3)', color: '#A78BFA' }}>
            Explore products
          </button>
        </div>
        
        <div className="flex items-center gap-8 text-sm mb-24" style={{ color: 'rgba(238,238,255,0.55)' }}>
          <div className="flex flex-col items-center">
            <span className="text-white font-bold text-lg mb-1">2,400+</span>
            <span>creators</span>
          </div>
          <div className="w-[1px] h-8" style={{ background: 'rgba(124,58,237,0.15)' }}></div>
          <div className="flex flex-col items-center">
            <span className="text-white font-bold text-lg mb-1">18,000+</span>
            <span>digital products</span>
          </div>
          <div className="w-[1px] h-8" style={{ background: 'rgba(124,58,237,0.15)' }}></div>
          <div className="flex flex-col items-center">
            <span className="text-white font-bold text-lg mb-1">ETB 4.2M</span>
            <span>total earned</span>
          </div>
        </div>

        {/* Floating Product UI Panel */}
        <div className="w-full max-w-4xl rounded-lg border relative glow-box" style={{ borderColor: 'rgba(124,58,237,0.15)', background: '#0E0E1A' }}>
          <div className="w-full h-full rounded-lg overflow-hidden" style={{ WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)' }}>
            <div className="h-12 border-b flex items-center px-4 gap-2" style={{ borderColor: 'rgba(124,58,237,0.15)', background: 'rgba(7,7,15,0.5)' }}>
               <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(238,238,255,0.1)' }}></div>
               <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(238,238,255,0.1)' }}></div>
               <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(238,238,255,0.1)' }}></div>
               <div className="ml-4 text-xs font-medium" style={{ color: 'rgba(238,238,255,0.3)' }}>saba.et/explore</div>
            </div>
            <div className="p-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-left pb-24">
              {[
                { title: 'Ethio-Jazz Samples Vol. 1', creator: 'Yonas B.', price: 'ETB 450', rating: '4.9', img: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(124,58,237,0.05))', avatar: 'linear-gradient(135deg, #7C3AED, #5E6AD2)' },
                { title: 'Addis UI Kit - Figma', creator: 'Hana T.', price: 'ETB 1,200', rating: '5.0', img: 'linear-gradient(135deg, rgba(79,70,229,0.2), rgba(79,70,229,0.05))', avatar: 'linear-gradient(135deg, #4F46E5, #3730A3)' },
                { title: 'Mastering Amharic Typography', creator: 'Dawit A.', price: 'ETB 850', rating: '4.8', img: 'linear-gradient(135deg, rgba(167,139,250,0.2), rgba(167,139,250,0.05))', avatar: 'linear-gradient(135deg, #A78BFA, #7C3AED)' },
              ].map((prod, i) => (
                <div key={i} className="rounded-[6px] border p-4 flex flex-col" style={{ borderColor: 'rgba(124,58,237,0.1)', background: 'rgba(238,238,255,0.02)' }}>
                  <div className="w-full h-32 rounded mb-5" style={{ background: prod.img }}></div>
                  <h3 className="text-[#EEEEFF] font-medium text-sm mb-2">{prod.title}</h3>
                  <p className="text-xs mb-4 flex items-center gap-2" style={{ color: 'rgba(238,238,255,0.55)' }}>
                    <span className="w-4 h-4 rounded-full inline-block" style={{ background: prod.avatar }}></span>
                    {prod.creator}
                  </p>
                  <div className="flex items-center justify-between mt-auto pt-4 border-t" style={{ borderColor: 'rgba(124,58,237,0.05)' }}>
                     <span className="font-semibold text-sm" style={{ color: '#A78BFA' }}>{prod.price}</span>
                     <span className="text-xs flex items-center gap-1 font-medium" style={{ color: 'rgba(238,238,255,0.4)' }}>
                       <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                       {prod.rating}
                     </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="py-24 px-6 max-w-5xl mx-auto z-10 relative">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { metric: '< 1 min', title: 'Instant Payouts', desc: 'Connect your Telebirr or CBE account and get paid immediately when you make a sale.', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> },
            { metric: '0%', title: 'Foreign Card Required', desc: 'Buyers pay in ETB with local payment methods. No Visa or Mastercard needed to buy.', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> },
            { metric: '100%', title: 'Ethiopian-Owned', desc: 'Built in Addis Ababa for local creators. We understand the market because we live it.', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> }
          ].map((f, i) => (
            <div key={i} className="rounded-lg border p-7 transition-colors hover:bg-[rgba(238,238,255,0.02)]" style={{ background: '#0E0E1A', borderColor: 'rgba(124,58,237,0.15)' }}>
              <div className="w-10 h-10 rounded mb-6 flex items-center justify-center" style={{ background: 'rgba(124,58,237,0.1)', color: '#A78BFA' }}>
                {f.icon}
              </div>
              <div className="text-3xl font-bold text-white mb-2 tracking-tight">{f.metric}</div>
              <h3 className="text-base font-medium text-white mb-2">{f.title}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: 'rgba(238,238,255,0.55)' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Marquee Strip */}
      <div className="w-full py-8 border-y relative z-10 overflow-hidden" style={{ borderColor: 'rgba(124,58,237,0.1)', background: 'rgba(14,14,26,0.3)' }}>
        <div className="animate-marquee items-center gap-10">
          {[...Array(4)].map((_, i) => (
            <React.Fragment key={i}>
              {['Yonas B · Music', 'Hana T · Design', 'Kalkidan M · Photography', 'Dawit A · Education', 'Sara M · Video'].map((creator, j) => (
                <div key={`${i}-${j}`} className="flex items-center gap-10 shrink-0">
                  <span className="text-[13px] font-medium tracking-wider uppercase" style={{ color: 'rgba(238,238,255,0.4)' }}>{creator}</span>
                  <div className="w-1.5 h-1.5 rotate-45 shrink-0" style={{ background: '#7C3AED' }}></div>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="py-32 px-6 max-w-4xl mx-auto z-10 relative">
        <div className="text-center mb-24">
          <h2 className="text-3xl font-bold text-white mb-4 tracking-tight">How SABA works</h2>
          <p className="text-sm mx-auto max-w-md" style={{ color: 'rgba(238,238,255,0.55)' }}>
            Start selling your digital products in minutes, not days.
          </p>
        </div>
        
        <div className="relative flex flex-col md:flex-row justify-between items-start gap-12 md:gap-6">
          {/* Connecting Line */}
          <div className="absolute top-6 left-[10%] right-[10%] h-[1px] hidden md:block" style={{ backgroundImage: 'linear-gradient(to right, rgba(124,58,237,0.3) 50%, transparent 50%)', backgroundSize: '8px 1px', backgroundRepeat: 'repeat-x' }}></div>
          
          {[
            { step: '1', title: 'Create your account', desc: 'Sign up for free and set up your creator profile in seconds.' },
            { step: '2', title: 'Upload your work', desc: 'Add files, set your price in ETB, and customize your product page.' },
            { step: '3', title: 'Earn in ETB', desc: 'Share your link. Buyers pay with Telebirr and funds go straight to you.' }
          ].map((step, i) => (
            <div key={i} className="flex-1 relative z-10 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full mb-6 flex items-center justify-center font-bold text-white text-lg shadow-lg border" style={{ background: '#0E0E1A', borderColor: 'rgba(124,58,237,0.4)', boxShadow: '0 0 20px rgba(124,58,237,0.15)' }}>
                {step.step}
              </div>
              <h3 className="text-base font-semibold text-white mb-3">{step.title}</h3>
              <p className="text-[13px] leading-relaxed max-w-[250px]" style={{ color: 'rgba(238,238,255,0.55)' }}>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA section */}
      <div className="py-24 px-6 z-10 relative">
        <div className="max-w-4xl mx-auto rounded-xl p-12 md:p-20 text-center relative overflow-hidden" style={{ background: '#0E0E1A', border: '1px solid rgba(124,58,237,0.2)' }}>
          {/* Glow behind text */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)', filter: 'blur(50px)' }}></div>
          
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 relative z-10 tracking-tight leading-tight">
            Ready to monetize <br className="hidden md:block"/> your creativity?
          </h2>
          <p className="text-[15px] mb-10 mx-auto max-w-lg relative z-10" style={{ color: 'rgba(238,238,255,0.55)' }}>
            Join thousands of Ethiopian creators making a living doing what they love. No hidden fees.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
            <button className="bg-gradient-btn text-white px-8 py-0 rounded-[2px] font-medium text-sm h-[44px] flex items-center justify-center transition-opacity hover:opacity-90 w-full sm:w-auto">
              Create free account
            </button>
            <button className="px-8 py-0 rounded-[2px] font-medium text-sm h-[44px] flex items-center justify-center border transition-colors hover:bg-[rgba(124,58,237,0.1)] w-full sm:w-auto" style={{ borderColor: 'rgba(124,58,237,0.3)', color: '#A78BFA' }}>
              Talk to sales
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-16 px-6 border-t relative z-10 mt-10" style={{ borderColor: 'rgba(124,58,237,0.1)', background: '#07070F' }}>
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-10 mb-16">
          <div className="col-span-2 md:col-span-1">
            <div className="font-bold text-xl tracking-tight text-gradient inline-block mb-6">SABA</div>
            <p className="text-[13px] leading-relaxed pr-4" style={{ color: 'rgba(238,238,255,0.3)' }}>
              Empowering Ethiopia's next generation of digital creators.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-[#EEEEFF] mb-6 text-[13px]">Platform</h4>
            <ul className="space-y-4 text-[13px]" style={{ color: 'rgba(238,238,255,0.55)' }}>
              <li><a href="#" className="hover:text-white transition-colors">Explore</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Telebirr Integration</a></li>
              <li><a href="#" className="hover:text-white transition-colors">CBE Support</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-[#EEEEFF] mb-6 text-[13px]">Resources</h4>
            <ul className="space-y-4 text-[13px]" style={{ color: 'rgba(238,238,255,0.55)' }}>
              <li><a href="#" className="hover:text-white transition-colors">Creator Guide</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-white transition-colors">API Docs</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Community</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-[#EEEEFF] mb-6 text-[13px]">Company</h4>
            <ul className="space-y-4 text-[13px]" style={{ color: 'rgba(238,238,255,0.55)' }}>
              <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Privacy</a></li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-5xl mx-auto pt-8 border-t flex flex-col md:flex-row items-center justify-between text-[13px]" style={{ borderColor: 'rgba(124,58,237,0.1)', color: 'rgba(238,238,255,0.3)' }}>
          <p>© {new Date().getFullYear()} Saba Tech. All rights reserved.</p>
          <p className="mt-2 md:mt-0">Made with care in Addis Ababa 🇪🇹</p>
        </div>
      </footer>
    </div>
  );
}
