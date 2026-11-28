import React from 'react';
import { LoaderCircle } from 'lucide-react';

const Loading = () => {
  const brandColor = "var(--brand-primary)";

  return (
    <div className="fixed inset-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm z-[100] flex flex-col items-center justify-center p-4">

      <div className="relative mb-8 flex items-center justify-center">
        
        {/* Layer 1: Outer glowing pulse effect */}
        <div
          className="absolute -inset-4 rounded-full opacity-30 animate-pulse"
          style={{ backgroundColor: brandColor, filter: 'blur(10px)' }}
        ></div>

        
        <div
          className="absolute h-[6rem] w-[6rem] rounded-full border-4 border-dashed animate-[spin_4s_linear_infinite] opacity-60"
          style={{ borderColor: brandColor }}
        ></div>
        
        {/* Layer 3: Main spinning icon (Lucide) with glowing border */}
        <div className="relative p-2 rounded-full border-4 bg-white/50 dark:bg-gray-800/50"
             style={{ borderColor: brandColor }}>
          <LoaderCircle
            className="h-16 w-16 animate-spin"
            style={{ color: brandColor }}
            strokeWidth={1.5}
          />
        </div>
      </div>

      {/* Loading text with subtle animation and brand color */}
      <div className="text-center">
        <p
          className="text-2xl font-semibold animate-pulse tracking-wide"
          style={{ color: brandColor }}
        >
          লোড হচ্ছে...
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
          দয়া করে কিছুক্ষণ অপেক্ষা করুন, আমরা তথ্যগুলো প্রস্তুত করছি।
        </p>
      </div>
    </div>
  );
};

export default Loading;