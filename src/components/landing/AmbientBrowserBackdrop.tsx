'use client';

import React, { useEffect, useState } from 'react';
import AnimatedPhoneBrowser, { BrowserScreenId } from './AnimatedPhoneBrowser';

interface FloatingBrowserSpec {
  id: string;
  screen: BrowserScreenId;
  url: string;
  city: string;
  dates: string;
  temp: string;
  className: string;
  parallaxSpeed: number;
}

const BACKDROP_PHONES: FloatingBrowserSpec[] = [
  {
    id: 'bg-fiji',
    screen: 'logistics',
    url: 'roamkit.app/t/fiji-coast',
    city: 'Fiji Coast Week',
    dates: 'Jul 10 – 17 · Offline',
    temp: '27°C',
    className: 'pt-ambient-phone pt-ambient-phone-1',
    parallaxSpeed: 0.08,
  },
  {
    id: 'bg-kyoto',
    screen: 'map',
    url: 'roamkit.app/t/kyoto',
    city: 'Kyoto Autumn',
    dates: 'Nov 10 – 15 · Offline',
    temp: '17°C',
    className: 'pt-ambient-phone pt-ambient-phone-2',
    parallaxSpeed: -0.06,
  },
  {
    id: 'bg-amalfi',
    screen: 'spend',
    url: 'roamkit.app/t/amalfi',
    city: 'Amalfi Road Trip',
    dates: 'Sep 4 – 11 · Offline',
    temp: '25°C',
    className: 'pt-ambient-phone pt-ambient-phone-3',
    parallaxSpeed: 0.07,
  },
  {
    id: 'bg-seoul',
    screen: 'plan',
    url: 'roamkit.app/t/seoul',
    city: 'Seoul City Week',
    dates: 'Oct 10 – 15 · Offline',
    temp: '19°C',
    className: 'pt-ambient-phone pt-ambient-phone-4',
    parallaxSpeed: -0.05,
  },
];

export default function AmbientBrowserBackdrop() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        setScrollY(window.scrollY || 0);
        raf = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="pt-ambient-backdrop" aria-hidden="true">
      {BACKDROP_PHONES.map((phone) => {
        const offset = Math.round(scrollY * phone.parallaxSpeed);
        return (
          <div
            key={phone.id}
            className={phone.className}
            style={{ '--parallax-y': `${offset}px` } as React.CSSProperties}
          >
            <div className="pt-ambient-float-inner">
              <AnimatedPhoneBrowser
                screen={phone.screen}
                url={phone.url}
                city={phone.city}
                dates={phone.dates}
                temp={phone.temp}
                compact
              />
            </div>
          </div>
        );
      })}
      <div className="pt-ambient-vignette" />
    </div>
  );
}
