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
  { nome: 'Musculação', cor: 'bg-verde', txt: 'Dois andares de equipamentos para ganhar massa e força.' },
  { nome: 'Muay Thai', cor: 'bg-ouro', txt: 'Técnica, condicionamento e a energia da luta.' },
  { nome: 'Morganti', cor: 'bg-azul', txt: 'Arte marcial brasileira, também para as crianças (Kids).' },
  { nome: 'Ginástica', cor: 'bg-verde', txt: 'Aulas coletivas com música boa e gente animada.' },
];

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
  { valor: 168, sufixo: '', rotulo: 'avaliações no Google, nota 4,8' },
  { valor: 3400, sufixo: '+', rotulo: 'seguidores no Instagram' },
];