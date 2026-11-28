import React from 'react';

interface AboutData {
  title: string;
  description: string;
}

const CommonBanner : React.FC<AboutData> = ({ title, description }) => {
    return (
        <div className="relative bg-secondary text-white h-[220px] md:h-[270px] px-4 overflow-hidden flex flex-col items-center justify-center text-center">

            
            <div className="absolute -top-10 -right-10 w-48 h-48  bg-secondary/30 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-secondary/30 rounded-full blur-3xl pointer-events-none"></div>

            {/* Main Content */}
            <div className="relative z-10 max-w-4xl mx-auto">
                {/* Title */}
                <h1 className="text-3xl md:text-4xl font-extrabold uppercase tracking-wider leading-tight drop-shadow-md">
                    {title}
                </h1>

                {/* Subtitle / Effective Date */}

                <p className="mt-3 sm:mt-4 text-xs sm:text-sm md:text-base font-semibold text-white/90 tracking-wide">
                    {description}
                </p>

            </div>

        </div>
    );
};

export default CommonBanner;