// TROQUE pelos dados reais da academia.
export const WHATSAPP = '5500000000000'; // DDI + DDD + número
export const WHATSAPP_MSG = 'Olá! Quero conhecer a Ritmo Brasil.';
export const INSTAGRAM = 'https://www.instagram.com/ritmo_brasil';
export const FACEBOOK = 'https://www.facebook.com/';
export const ENDERECO = 'R. Cônego Antônio Pinto, 266 - Jardim Domitila, São Paulo - SP, 04468-000';
export const HORARIO = 'Seg a Sex: a partir das 06h (confirme o horário de fechamento e o de sábado)';
export const MAPA_QUERY = 'Academia Ritmo Brasil, R. Cônego Antônio Pinto, 266, São Paulo';

// Coordenadas: no Google Maps, clique com o botão direito no pino da academia
// e clique nos números que aparecem no topo do menu (eles são copiados).
export const MAPA = { lat: -23.6935, lng: -46.6615 }; // AJUSTE para o valor real

export const MODALIDADES = [
  { nome: 'Musculação', tag: 'Força', bg: 'bg-papel', fg: 'text-tinta', txt: 'Dois andares de equipamentos para ganhar massa e força.' },
  { nome: 'Muay Thai', tag: 'Luta', bg: 'bg-ouro', fg: 'text-tinta', txt: 'Técnica, condicionamento e a energia da luta.' },
  { nome: 'Morganti', tag: 'Arte marcial', bg: 'bg-azul', fg: 'text-white', txt: 'Arte marcial brasileira, também para as crianças (Kids).' },
  { nome: 'Ginástica', tag: 'Aula coletiva', bg: 'bg-verde-escuro', fg: 'text-papel', txt: 'Aulas coletivas com música boa e gente animada.' },
];

// Dias válidos: Dom, Seg, Ter, Qua, Qui, Sex, Sáb
export type Aula = { dia: string; hora: string; nome: string };
export const AULAS: Aula[] = [
  { dia: 'Seg', hora: '07:30', nome: 'Ginástica' },
  { dia: 'Seg', hora: '08:00', nome: 'Muay Thai' },
  { dia: 'Seg', hora: '18:40', nome: 'Morganti' },
  { dia: 'Ter', hora: '07:30', nome: 'Ginástica' },
  { dia: 'Ter', hora: '19:00', nome: 'Muay Thai' },
  { dia: 'Qua', hora: '18:40', nome: 'Morganti' },
  { dia: 'Qui', hora: '08:00', nome: 'Muay Thai' },
  { dia: 'Sex', hora: '07:30', nome: 'Ginástica' },
];

export const NUMEROS = [
  { valor: 2, sufixo: '', rotulo: 'andares de treino' },
  { valor: AULAS.length, sufixo: '', rotulo: 'aulas coletivas por semana' },
  { valor: 168, sufixo: '', rotulo: 'avaliações no Google, nota 4,8' },
];

// Fotos em public/fotos/
// A 1ª é o DESTAQUE: use uma foto ampla do espaço (não um close).
// "pos" controla o enquadramento (ajuste o % vertical até o rosto/ação ficar bem).
export type Foto = { src: string; alt: string; titulo: string; desc: string; pos: string };
export const FOTOS: Foto[] = [
  {
    src: 'fotos/salao.jpg',
    alt: 'Aluna treinando na sala de musculação',
    titulo: 'Musculação',
    desc: 'Dois andares de equipamentos, com espaço para todo mundo treinar.',
    pos: 'object-[center_40%]',
  },
  {
    src: 'fotos/luta.jpg',
    alt: 'Treino de Muay Thai com aparadores',
    titulo: 'Muay Thai',
    desc: 'Técnica, condicionamento e disciplina.',
    pos: 'object-[center_30%]',
  },
  {
    src: 'fotos/halteres.jpg',
    alt: 'Aluno treinando com halteres',
    titulo: 'Acompanhamento',
    desc: 'Professores perto de você em cada série.',
    pos: 'object-[center_25%]',
  },
];