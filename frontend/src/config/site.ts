export const siteConfig = {
  name: 'Alertas Ambientales Yumbo',
  shortName: 'Alertas Yumbo',
  tagline: 'Iniciativa ciudadana para proteger el ambiente en Yumbo, Valle del Cauca.',
  logos: {
    principal: {
      src: '/logos/logo-principal.svg',
      alt: 'Logo Alertas Ambientales Yumbo',
    },
    aliado: {
      src: '/logos/logo-aliado.svg',
      alt: 'Logo organización aliada (placeholder)',
    },
  },
  home: {
    badge: 'Participación ciudadana · Yumbo',
    title: 'Reporta alertas ambientales en tu barrio',
    subtitle:
      'Ayúdanos a visibilizar y dar seguimiento a situaciones que afectan el aire, el agua, el suelo y la tranquilidad de nuestra comunidad.',
    videoTitle: '¿Por qué es importante reportar los impactos ambientales?',
    videoUrl:
      import.meta.env.VITE_VIDEO_URL ||
      'https://www.youtube-nocookie.com/embed/ID_DEL_VIDEO',
    videoNote:
      'Reemplaza VITE_VIDEO_URL en tu archivo .env con el enlace embed (youtube-nocookie.com) del video definitivo.',
    explanationTitle: '¿Qué puedes reportar?',
    explanationParagraphs: [
      'Las quemas a cielo abierto, los vertimientos en quebradas o canales, los olores ofensivos, el ruido excesivo, la mala disposición de residuos y la tala no autorizada afectan directamente la salud pública y los ecosistemas de Yumbo.',
      'Cada reporte genera un número de radicado único para su seguimiento y envía una notificación al equipo encargado y a tu correo electrónico.',
    ],
    ctaLabel: 'Hacer un reporte',
  },
  contact: {
    organization: 'Iniciativa Alertas Ambientales Yumbo (placeholder)',
    address: 'Yumbo, Valle del Cauca, Colombia',
    email: 'contacto@alertasyumbo-placeholder.org',
    habeasDataEmail: 'datos@alertasyumbo-placeholder.org',
    phone: '+57 300 000 0000 (placeholder)',
    schedule: 'Lunes a viernes, 8:00 a. m. – 5:00 p. m.',
  },
  politicaVersion: '1.0',
};

