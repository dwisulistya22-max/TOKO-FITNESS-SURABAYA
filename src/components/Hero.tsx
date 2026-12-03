import { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import MarketplaceButtons from './MarketplaceButtons';

const PROJECT_IDS = ['qi4rocc0', '856jrik3'];
const DATASET = 'production';
const DEFAULT_BG = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1920';

const Hero = () => {
  const [logoUrl, setLogoUrl] = useState<string>('/logo.png');
  const [bgUrl, setBgUrl] = useState<string>(DEFAULT_BG);

  useEffect(() => {
    const fetchHeroData = async () => {
      const query = encodeURIComponent(`{
        "store": *[_type in ["storeConfig","storeInfo","settings"]][0]{
          "logo": coalesce(logo.asset->url, image.asset->url, photo.asset->url, "")
        },
        "banner": *[_type in ["slider", "banner", "hero"]][0]{
          "bgImage": coalesce(
            image.asset->url, 
            gambar.asset->url, 
            photo.asset->url, 
            foto.asset->url,
            bannerImage.asset->url,
            ""
          )
        }
      }`);

      for (const id of PROJECT_IDS) {
        try {
          const res = await fetch(
            `https://${id}.api.sanity.io/v2024-01-01/data/query/${DATASET}?query=${query}`,
            { cache: 'no-store' }
          );
          const data = await res.json();

          if (data?.result) {
            if (data.result.store?.logo) {
              // logo: pakai lokal (transparan, tanpa kotak)
            }
            if (data.result.banner?.bgImage) {
              setBgUrl(data.result.banner.bgImage);
            }
            break;
          }
        } catch (err) {
          console.error('Error fetching hero data:', err);
        }
      }
    };

    fetchHeroData();
  }, []);

  return (
    <section id="hero" className="relative min-h-[75vh] bg-gray-950 text-white flex items-center overflow-hidden py-12">
      
      {/* GAMBAR BACKGROUND */}
      <div className="absolute inset-0 z-0">
        <img
          src={bgUrl}
          alt="Gym Background"
          className="w-full h-full object-cover object-center opacity-75 scale-105 transform transition-transform duration-1000"
          onError={(e: any) => {
            e.target.src = DEFAULT_BG;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 z-10" />
      </div>

      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="max-w-4xl flex flex-col items-start text-left space-y-6">
          
          {/* 1. LOGO RESMI */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="relative pt-2"
          >
            {/* SINAR BELAKANG — menembus kisi-kisi logo */}
            <div
              aria-hidden="true"
              className="absolute -inset-5 sm:-inset-7 rounded-[2rem] pointer-events-none animate-pulse bg-[radial-gradient(closest-side,rgba(56,189,248,0.55),rgba(37,99,235,0.32),transparent_75%)] blur-xl"
            />
            {/* LAMPU KARNAVAL — DI BELAKANG logo (2 meredup) */}
            <div
              aria-hidden="true"
              className="absolute left-[30%] -bottom-6 h-[180%] w-0 pointer-events-none"
            >
              {[
                { w: 'w-14 sm:w-16', op: 0.35, blur: 'blur-[7px]', dur: 4.0, delay: 0 },
                { w: 'w-9 sm:w-10', op: 0.2, blur: 'blur-[8px]', dur: 5.0, delay: 0.7 },
              ].map((b, i) => (
                <span
                  key={i}
                  className={`absolute bottom-0 left-0 h-full ${b.w} ${b.blur} origin-bottom`}
                  style={{
                    background:
                      'linear-gradient(to top, rgba(186,250,252,0.9), rgba(103,232,249,0.4) 45%, rgba(56,189,248,0) 85%)',
                    clipPath: 'polygon(40% 100%, 60% 100%, 100% 0, 0 0)',
                    mixBlendMode: 'screen',
                    animation: `carnivalSweep ${b.dur}s ease-in-out ${b.delay}s infinite alternate`,
                    opacity: b.op,
                  }}
                />
              ))}
              {/* bias cahaya di titik lampu */}
              <span className="absolute -bottom-5 left-1/2 h-16 w-28 -translate-x-1/2 rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(186,250,252,0.55),rgba(103,232,249,0.25),transparent)] blur-md" />
            </div>
            <img
              src={logoUrl}
              alt="Toko Fitness Surabaya Official Logo"
              className="relative h-32 sm:h-44 lg:h-52 w-auto object-contain rounded-2xl drop-shadow-[0_10px_25px_rgba(0,0,0,0.95)]"
              style={{ filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.8)) drop-shadow(0 0 14px rgba(125,211,252,0.45)) contrast(1.12) saturate(1.25)' }}
              onError={(e: any) => {
                e.target.src = '/logo.png';
              }}
            />
            {/* LAMPU KARNAVAL — DI DEPAN logo (1 terang + 1 redup) */}
            <div
              aria-hidden="true"
              className="absolute left-[30%] -bottom-6 h-[180%] w-0 pointer-events-none mix-blend-screen"
            >
              {[
                { w: 'w-20 sm:w-24', op: 0.9, blur: 'blur-[5px]', dur: 3.6, delay: 0.2 },
                { w: 'w-12 sm:w-14', op: 0.45, blur: 'blur-[7px]', dur: 4.6, delay: 1.0 },
              ].map((b, i) => (
                <span
                  key={i}
                  className={`absolute bottom-0 left-0 h-full ${b.w} ${b.blur} origin-bottom`}
                  style={{
                    background:
                      'linear-gradient(to top, rgba(186,250,252,0.95), rgba(103,232,249,0.45) 45%, rgba(56,189,248,0) 85%)',
                    clipPath: 'polygon(40% 100%, 60% 100%, 100% 0, 0 0)',
                    animation: `carnivalSweep ${b.dur}s ease-in-out ${b.delay}s infinite alternate`,
                    opacity: b.op,
                  }}
                />
              ))}
            </div>
          </motion.div>

          {/* 2. TULISAN JUDUL UTAMA */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight italic leading-tight text-white drop-shadow-md"
          >
            Kualitas Gym{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-red-600 to-orange-500">
              Profesional
            </span>{' '}
            <br />
            Di Rumah Anda
          </motion.h1>

          {/* 3. DESKRIPSI DAN BADGES DI BAWAHNYA */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex flex-col items-start gap-4 pt-6 border-t border-white/20 w-full"
          >
            {/* TULISAN DESKRIPSI */}
            <p className="text-gray-200 text-xs sm:text-sm max-w-2xl leading-relaxed font-medium drop-shadow">
              Pusat penyedia alat fitness terlengkap dan terpercaya di Surabaya. Siap kirim & pasang langsung di rumah Anda. Tersedia juga di Shopee, Lazada, Tokopedia & TikTok.
            </p>

            {/* BADGES SEJAJAR HORIZONTAL */}
            <div className="flex flex-row items-center gap-3 text-xs sm:text-sm text-white pt-1">
              {/* BADGE GARANSI RESMI 1 TAHUN */}
              <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/20 shadow-lg whitespace-nowrap">
                <ShieldCheck size={16} className="text-red-500 shrink-0" />
                <span>Garansi Resmi 1 Tahun</span>
              </div>
              
              <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/20 shadow-lg whitespace-nowrap">
                <CheckCircle2 size={16} className="text-red-500 shrink-0" />
                <span>Unit 100% Original & Baru</span>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
