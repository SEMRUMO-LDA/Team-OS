import { Person, ProjectType } from './types';

export const DEFAULT_TEAM: Person[] = [
  { id:'tp', name:'Tiago Pacheco', role:'Gestor / Estratégia', color:'#1a1a1a', initials: 'TP',
    skills:{ 'Gestão Geral':'expert','Fecho/Vendas':'expert','Estratégia Marketing':'expert','Web Dev/Vibe Coding':'expert','Paid Media':'expert','Public Relations':'expert','Copy Writing':'learning','Organização Capturas':'learning' }},
  { id:'mm', name:'Marco Martinho', role:'Design & Branding', color:'#7c3aed', initials: 'MM',
    skills:{ 'Branding/Visual Identity':'expert','Design Online/Offline':'expert','Backup Support':'learning','Content Capture/Edit':'learning','Copy Writing':'learning' }},
  { id:'tg', name:'Tiago Girão', role:'Digital & Design', color:'#0891b2', initials: 'TG',
    skills:{ 'Web Dev/Vibe Coding':'expert','UI/UX':'expert','Design Online/Offline':'expert','Content Capture/Edit':'expert','Branding/Visual Identity':'learning' }},
  { id:'de', name:'Daniela Esteves', role:'Social & Copy', color:'#be185d', initials: 'DE',
    skills:{ 'Social Media/Meta':'expert','Paid Media':'expert','Copy Writing':'expert','Organização Capturas':'expert','Newsletters':'expert','Content Capture/Edit':'learning' }},
  { id:'ms', name:'Mafalda Sousa', role:'Design & Conteúdo', color:'#b45309', initials: 'MS',
    skills:{ 'Design Online/Offline':'expert','Content Capture/Edit':'expert','Copy Writing':'expert','Newsletters':'expert','Branding/Visual Identity':'learning','Social Media/Meta':'learning' }},
  { id:'ml', name:'Mara Luz', role:'Design & Conteúdo', color:'#065f46', initials: 'ML',
    skills:{ 'Branding/Visual Identity':'expert','Design Online/Offline':'expert','Backup Support':'learning','Content Capture/Edit':'learning' }}
];

export const DEFAULT_SKILLS = [
  'Gestão Geral','Backup Support','Fecho/Vendas','Estratégia Marketing',
  'Web Dev/Vibe Coding','UI/UX','Branding/Visual Identity','Design Online/Offline',
  'Content Capture/Edit','Social Media/Meta','Paid Media','Public Relations',
  'Copy Writing','Organização Capturas','Newsletters'
];

export const SKILL_CATEGORIES: Record<string, string> = {
  'Gestão Geral': 'ops', 'Backup Support': 'ops', 'Fecho/Vendas': 'strategy',
  'Estratégia Marketing': 'strategy', 'Web Dev/Vibe Coding': 'digital',
  'UI/UX': 'digital', 'Branding/Visual Identity': 'design',
  'Design Online/Offline': 'design', 'Content Capture/Edit': 'content',
  'Social Media/Meta': 'social', 'Paid Media': 'social',
  'Public Relations': 'pr', 'Copy Writing': 'copy',
  'Organização Capturas': 'content', 'Newsletters': 'digital'
};

export const TYPE_DEFS: ProjectType[] = [
  { id:'design',   icon:'🎨', label:'Design & Visual',      skills:['Branding/Visual Identity','Design Online/Offline','UI/UX'] },
  { id:'digital',  icon:'💻', label:'Web / Digital',         skills:['Web Dev/Vibe Coding','UI/UX','Newsletters'] },
  { id:'content',  icon:'📸', label:'Conteúdo & Produção',   skills:['Content Capture/Edit','Organização Capturas'] },
  { id:'social',   icon:'📱', label:'Social & Paid',         skills:['Social Media/Meta','Paid Media'] },
  { id:'copy',     icon:'✍️', label:'Copy & Comunicação',    skills:['Copy Writing','Newsletters'] },
  { id:'strategy', icon:'🎯', label:'Estratégia',            skills:['Estratégia Marketing','Fecho/Vendas'] },
  { id:'ops',      icon:'⚙️', label:'Operações & Gestão',    skills:['Gestão Geral','Backup Support'] },
  { id:'pr',       icon:'📣', label:'PR & Relações Públicas',skills:['Public Relations'] },
];
