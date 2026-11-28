"use client";

import React from "react";

interface CenteredProductGridProps {
  children: React.ReactNode[];
}

export default function CenteredProductGrid({
  children,
}: CenteredProductGridProps) {
  const items = React.Children.toArray(children);
  const total = items.length;

  const remainder = total % 4;
  const lastRowStart = total - remainder;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {items.map((child, index) => {
        let className = "";

        if (index === lastRowStart) {
          if (remainder === 1) {
            className = "md:col-start-2";
          } else if (remainder === 2) {
            className = "md:col-start-2";
          }
        }

        return (
          <div key={index} className={`min-w-0 ${className}`}>
            {child}
          </div>
        );
      })}
    </div>
  );
}
