import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  IllusArduino,
  IllusRoadmapDian,
  IllusRoadmapMobile,
  IllusRoadmapRfid,
  IllusRoadmapScale,
} from './IllustratedIcons';

export interface CarouselSlide {
  id: string;
  kicker: string;
  title: string;
  description: string;
  actionLabel: string;
  icon: React.FC<{ className?: string }>;
  onAction: () => void;
}

interface HighlightCarouselProps {
  onNavigateArduino: () => void;
  onInspectRoadmap: (roadmapId: string) => void;
}

export const HighlightCarousel: React.FC<HighlightCarouselProps> = ({
  onNavigateArduino,
  onInspectRoadmap,
}) => {
  const slides: CarouselSlide[] = [
    {
      id: 'arduino-live',
      kicker: 'Hardware Activo · Stocky',
      title: 'Localización Física con LED Arduino',
      description:
        'Enciende indicadores LED en pasillo, estante y nivel mediante comunicación Serial UART o red LAN para picking sin errores.',
      actionLabel: 'Abrir consola Arduino',
      icon: IllusArduino,
      onAction: onNavigateArduino,
    },
    {
      id: 'dian',
      kicker: 'Evolución · Stocky 1.2',
      title: 'Facturación Electrónica (API DIAN)',
      description:
        'Transmisión XML UBL 2.1 con firma digital, CUFE y código QR fiscal directo en tirilla térmica.',
      actionLabel: 'Ver especificaciones',
      icon: IllusRoadmapDian,
      onAction: () => onInspectRoadmap('dian'),
    },
    {
      id: 'rfid',
      kicker: 'Evolución · Stocky 1.3',
      title: 'Integración RFID UHF en Bodega',
      description:
        'Conteo masivo sin línea de vista de hasta 200 etiquetas por segundo conciliado con el Kárdex.',
      actionLabel: 'Ver especificaciones',
      icon: IllusRoadmapRfid,
      onAction: () => onInspectRoadmap('rfid'),
    },
    {
      id: 'mobile',
      kicker: 'Evolución · Stocky 1.4',
      title: 'Aplicación Móvil Nativa (iOS / Android)',
      description:
        'Escaneo por cámara en pasillo, consulta rápida de precios y toma de conteos físicos vía Wi-Fi.',
      actionLabel: 'Ver especificaciones',
      icon: IllusRoadmapMobile,
      onAction: () => onInspectRoadmap('mobile'),
    },
    {
      id: 'scales',
      kicker: 'Evolución · Stocky 1.5',
      title: 'Soporte para Balanzas Comerciales',
      description:
        'Captura automática de peso por RS-232 o USB HID directo al carrito POS para venta a granel.',
      actionLabel: 'Ver especificaciones',
      icon: IllusRoadmapScale,
      onAction: () => onInspectRoadmap('scales'),
    },
  ];

  const [index, setIndex] = useState(0);
  const current = slides[index];
  const Icon = current.icon;

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <div className="h-full rounded-xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/80 via-white to-purple-50/70 dark:from-violet-950/30 dark:via-neutral-900 dark:to-purple-950/20 p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="h-12 w-12 rounded-xl bg-white dark:bg-neutral-900 border border-violet-200 dark:border-violet-800 flex items-center justify-center shrink-0 shadow-xs">
            <Icon className="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
              {current.kicker}
            </p>
            <h3 className="font-display font-bold text-base text-neutral-950 dark:text-white truncate">
              {current.title}
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5 line-clamp-2">
              {current.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={prev}
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1.5 hover:border-violet-500"
            aria-label="Diapositiva anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1.5 hover:border-violet-500"
            aria-label="Siguiente diapositiva"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Ir a ${s.title}`}
              className={`h-2 rounded-full transition-all ${
                idx === index
                  ? 'w-6 bg-violet-600'
                  : 'w-2 bg-neutral-300 dark:bg-neutral-700 hover:bg-violet-400'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={current.onAction}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300 hover:underline whitespace-nowrap"
        >
          <span>{current.actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
