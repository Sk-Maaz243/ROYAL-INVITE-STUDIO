import React, { useMemo } from 'react';
import type {
  LangCode,
  ProgrammeStyle,
  ThemeMeta,
  TraditionType,
  WeddingEvent,
} from '../types/invite';
import {
  AutoSlideCards,
  type AutoSlideItem,
  type CardDesignVariant,
} from './AutoSlideCards';

interface ProgrammeSectionProps {
  theme: ThemeMeta;
  tradition: TraditionType;
  programmeStyle?: ProgrammeStyle;
  designVariant?: CardDesignVariant;
  events: WeddingEvent[];
  activeLang: LangCode;
  compact?: boolean;
  formatDateFn: (day: string, opts: Intl.DateTimeFormatOptions) => string;
  formatTimeFn: (t: string) => string;
}

function getEventDisplayTitle(ev: WeddingEvent, lang: LangCode): string {
  if (lang === 'hi') return ev.name_hi || ev.name_ur || ev.name;
  if (lang === 'ur') return ev.name_ur || ev.name;
  return ev.name;
}

function mapProgrammeVariant(style?: ProgrammeStyle): CardDesignVariant {
  switch (style) {
    case 'carousel':
      return 'passport';
    case 'arch-chart':
      return 'arch';
    case 'booklet':
      return 'deck';
    case 'timeline':
    default:
      return 'timeline';
  }
}

export const ProgrammeSection: React.FC<ProgrammeSectionProps> = ({
  theme,
  tradition,
  programmeStyle,
  designVariant,
  events,
  activeLang,
  compact = false,
  formatDateFn,
  formatTimeFn,
}) => {
  const isHindu = tradition === 'hindu';
  const isHindi = activeLang === 'hi';
  const isUrdu = activeLang === 'ur';
  const isSec = activeLang !== 'en';
  const cardVariant =
    designVariant || mapProgrammeVariant(programmeStyle || theme.programmeStyle);

  const cleanEvents = useMemo(
    () =>
      [...events]
        .filter((e) => e.name.trim())
        .sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    [events],
  );

  const slideItems = useMemo<AutoSlideItem[]>(() => {
    return cleanEvents.map((ev, idx) => {
      const dateStr = formatDateFn(ev.date, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
      const timeStr = formatTimeFn(ev.time);
      return {
        id: `prog-ev-${idx}-${ev.name}`,
        kicker: isHindi
          ? isHindu
            ? 'शुभ मांगलिक अवसर'
            : 'शुभ कार्यक्रम'
          : isUrdu
            ? 'تقریب کی تفصیل'
            : isHindu
              ? 'Auspicious Ceremony'
              : 'Celebration Highlight',
        title: getEventDisplayTitle(ev, activeLang),
        body: ev.subtitle || `${dateStr} · ${timeStr}`,
        meta: ev.subtitle ? `${dateStr} · ${timeStr}` : undefined,
      };
    });
  }, [cleanEvents, activeLang, formatDateFn, formatTimeFn, isHindi, isHindu, isUrdu]);

  if (slideItems.length === 0) return null;

  const sectionHeading = isHindi
    ? isHindu
      ? 'मांगलिक कार्यक्रम'
      : 'दावत एवं तक़रीबात'
    : isUrdu
      ? 'شادی کی تقریبات'
      : isHindu
        ? 'Wedding Ceremonies'
        : 'Programme';

  const subHeading = isHindi
    ? 'शुभ अवसर एवं समय'
    : isUrdu
      ? 'تقریبات کی تفصیل'
      : 'Celebration Highlights';

  return (
    <div
      className={`w-full min-w-0 mx-auto ${
        (cardVariant === 'arch' || cardVariant === 'ribbon' || cardVariant === 'flip') && !compact
          ? 'max-w-3xl'
          : 'max-w-xl'
      }`}
    >
      <h2
        className={`${isSec ? 'font-bold text-3xl' : 'font-script text-5xl'} mb-1.5`}
        style={{ color: theme.palette.head }}
      >
        {sectionHeading}
      </h2>
      <p className="text-[11px] font-playfair uppercase tracking-[0.18em] opacity-80 mb-7">
        {subHeading}
      </p>

      <AutoSlideCards
        items={slideItems}
        theme={theme}
        isRtl={isUrdu}
        isSecLang={isSec}
        activeLang={activeLang}
        compact={compact}
        variant={cardVariant}
      />
    </div>
  );
};
