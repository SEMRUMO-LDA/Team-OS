/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  ArrowRight, 
  Check, 
  ChevronLeft, 
  RotateCcw, 
  Trash2, 
  X,
  UserPlus,
  Cpu,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Person, SkillLevel, FlowState } from './types';
import { DEFAULT_TEAM, DEFAULT_SKILLS, SKILL_CATEGORIES, TYPE_DEFS } from './constants';
import { supabase } from './supabaseClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<'skills' | 'flow'>('skills');
  const [team, setTeam] = useState<Person[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [personModal, setPersonModal] = useState<{ open: boolean; person: Person | null }>({ open: false, person: null });
  const [skillModal, setSkillModal] = useState<{ open: boolean; index: number | null }>({ open: false, index: null });

  // Flow states
  const [flowStep, setFlowStep] = useState(1);
  const [flowState, setFlowState] = useState<FlowState>({
    type: null,
    subtype: null,
    reqSkills: [],
    level: null
  });

  // Load data from Supabase
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Helper to check env vars
      const getEnv = (name: string) => {
        const val = import.meta.env[name];
        if (val && val !== `MY_${name.replace('VITE_', '')}`) return val;
        return import.meta.env[name.replace('VITE_', '')];
      };

      const url = getEnv('VITE_SUPABASE_URL');
      const key = getEnv('VITE_SUPABASE_ANON_KEY');

      if (!url || !url.startsWith('http')) {
        throw new Error('VITE_SUPABASE_URL em falta ou inválido. Verifique se adicionou o URL corretamente aos Secrets.');
      }
      if (!key) {
        throw new Error('VITE_SUPABASE_ANON_KEY em falta. Verifique se adicionou a chave anon aos Secrets.');
      }
      if (!supabase) {
        throw new Error('O cliente Supabase não pôde ser inicializado. Verifique se o URL é válido.');
      }

      // Fetch skills
      const { data: skillsData, error: skillsError } = await supabase
        .from('skills')
        .select('*')
        .order('created_at', { ascending: true });

      if (skillsError) throw skillsError;

      // Fetch team
      const { data: teamData, error: teamError } = await supabase
        .from('team')
        .select('*')
        .order('created_at', { ascending: true });

      if (teamError) throw teamError;

      // If database is empty, seed with defaults
      if (skillsData.length === 0 && teamData.length === 0) {
        setSkills(DEFAULT_SKILLS);
        setTeam(DEFAULT_TEAM);
      } else {
        // Sync skills and categories
        const newSkills: string[] = [];
        skillsData.forEach(s => {
          newSkills.push(s.name);
          if (s.category) {
            SKILL_CATEGORIES[s.name] = s.category;
          }
        });
        setSkills(newSkills);
        setTeam(teamData);
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError('Erro ao ligar ao Supabase. Verifique as suas variáveis de ambiente e tabelas.');
      // Fallback to localStorage if Supabase fails
      const savedTeam = localStorage.getItem('teamos_team');
      const savedSkills = localStorage.getItem('teamos_skills');
      if (savedTeam) setTeam(JSON.parse(savedTeam));
      if (savedSkills) setSkills(JSON.parse(savedSkills));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCycleSkill = async (personId: string, skillName: string) => {
    const person = team.find(p => p.id === personId);
    if (!person) return;

    const cur = person.skills[skillName] || 'none';
    const next: SkillLevel = cur === 'none' ? 'expert' : cur === 'expert' ? 'learning' : 'none';
    const newSkills = { ...person.skills };
    
    if (next === 'none') {
      delete newSkills[skillName];
    } else {
      newSkills[skillName] = next;
    }

    // Optimistic update
    const updatedTeam = team.map(p => p.id === personId ? { ...p, skills: newSkills } : p);
    setTeam(updatedTeam);

    try {
      const { error: updateError } = await supabase
        .from('team')
        .update({ skills: newSkills })
        .eq('id', personId);

      if (updateError) throw updateError;
      setShowSaveIndicator(true);
      setTimeout(() => setShowSaveIndicator(false), 2000);
    } catch (err) {
      console.error('Error updating skill:', err);
      // Rollback on error
      fetchData();
    }
  };

  const handleSavePerson = async (name: string, role: string, color: string) => {
    try {
      if (personModal.person) {
        // Update
        const { error: updateError } = await supabase
          .from('team')
          .update({ name, role, color })
          .eq('id', personModal.person.id);

        if (updateError) throw updateError;
      } else {
        // Insert
        const parts = name.split(' ');
        const initials = parts.length >= 2 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
        const { error: insertError } = await supabase
          .from('team')
          .insert([{ 
            name, 
            role, 
            color, 
            initials: initials.toUpperCase(), 
            skills: {} 
          }]);

        if (insertError) throw insertError;
      }
      fetchData();
      setPersonModal({ open: false, person: null });
    } catch (err) {
      console.error('Error saving person:', err);
      setError('Erro ao guardar pessoa no Supabase.');
    }
  };

  const handleDeletePerson = async () => {
    if (!personModal.person) return;
    try {
      const { error: deleteError } = await supabase
        .from('team')
        .delete()
        .eq('id', personModal.person.id);

      if (deleteError) throw deleteError;
      fetchData();
      setPersonModal({ open: false, person: null });
    } catch (err) {
      console.error('Error deleting person:', err);
      setError('Erro ao eliminar pessoa no Supabase.');
    }
  };

  const handleSaveSkill = async (name: string, category: string) => {
    try {
      if (skillModal.index !== null) {
        const oldName = skills[skillModal.index];
        
        // Update skill name in 'skills' table
        const { error: skillUpdateError } = await supabase
          .from('skills')
          .update({ name, category })
          .eq('name', oldName);

        if (skillUpdateError) throw skillUpdateError;

        // If name changed, update all team members' skills JSON
        if (oldName !== name) {
          const updatedTeam = team.map(p => {
            if (p.skills[oldName]) {
              const newSkills = { ...p.skills };
              newSkills[name] = newSkills[oldName];
              delete newSkills[oldName];
              return { ...p, skills: newSkills };
            }
            return p;
          });

          // This is a bit complex for a single update, ideally done via RPC or multiple updates
          // For simplicity in this demo, we'll update each person
          for (const p of updatedTeam) {
            if (p.skills !== team.find(tp => tp.id === p.id)?.skills) {
              await supabase.from('team').update({ skills: p.skills }).eq('id', p.id);
            }
          }
        }
      } else {
        // Insert new skill
        const { error: skillInsertError } = await supabase
          .from('skills')
          .insert([{ name, category }]);

        if (skillInsertError) throw skillInsertError;
      }
      
      if (category) {
        SKILL_CATEGORIES[name] = category;
      }

      fetchData();
      setSkillModal({ open: false, index: null });
    } catch (err) {
      console.error('Error saving skill:', err);
      setError('Erro ao guardar skill no Supabase.');
    }
  };

  const handleDeleteSkill = async () => {
    if (skillModal.index === null) return;
    const name = skills[skillModal.index];
    try {
      // Delete from skills table
      const { error: skillDeleteError } = await supabase
        .from('skills')
        .delete()
        .eq('name', name);

      if (skillDeleteError) throw skillDeleteError;

      // Remove from all team members
      for (const p of team) {
        if (p.skills[name]) {
          const newSkills = { ...p.skills };
          delete newSkills[name];
          await supabase.from('team').update({ skills: newSkills }).eq('id', p.id);
        }
      }

      fetchData();
      setSkillModal({ open: false, index: null });
    } catch (err) {
      console.error('Error deleting skill:', err);
      setError('Erro ao eliminar skill no Supabase.');
    }
  };

  // Flow Logic
  const flowSelectType = (typeId: string) => {
    const typeDef = TYPE_DEFS.find(t => t.id === typeId);
    const categorySkills = skills.filter(sk => (SKILL_CATEGORIES[sk] || 'other') === typeId);
    const allRelevant = [...new Set([...(typeDef?.skills.filter(s => skills.includes(s)) || []), ...categorySkills])];
    
    setFlowState({ ...flowState, type: typeId });
    setFlowStep(2);
  };

  const flowSelectSubtype = (label: string, reqSkills: string[]) => {
    setFlowState({ ...flowState, subtype: label, reqSkills });
    setFlowStep(3);
  };

  const flowSelectLevel = (level: 'expert' | 'learning') => {
    setFlowState({ ...flowState, level });
    setFlowStep(4);
  };

  const flowRestart = () => {
    setFlowState({ type: null, subtype: null, reqSkills: [], level: null });
    setFlowStep(1);
  };

  const recommendation = useMemo(() => {
    if (flowStep !== 4) return null;
    const { reqSkills, level } = flowState;
    
    const scored = team.map(person => {
      const expertMatches = reqSkills.filter(s => person.skills[s] === 'expert');
      const learningMatches = reqSkills.filter(s => person.skills[s] === 'learning');
      let score = 0;
      if (level === 'expert') {
        score += expertMatches.length * 3;
        score += learningMatches.length * 1;
      } else {
        score += learningMatches.length * 3;
        score += expertMatches.length * 2;
      }
      return { ...person, score, expertMatches, learningMatches };
    }).filter(p => p.score > 0).sort((a, b) => b.score - a.score);

    return {
      lead: scored[0] || null,
      supports: scored.slice(1, 3)
    };
  }, [flowStep, flowState, team]);

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-bg/95 backdrop-blur-md border-b border-border px-8 flex items-center gap-0">
        <div className="font-syne font-extrabold text-[15px] py-4 mr-8 tracking-tighter flex-shrink-0">
          Team<span className="text-gold-dark">OS</span>
        </div>
        <button 
          onClick={() => setActiveTab('skills')}
          className={`font-dm text-[13px] font-medium px-[18px] py-5 bg-none cursor-pointer border-b-2 transition-all flex items-center gap-[7px] whitespace-nowrap mb-[-1px] ${activeTab === 'skills' ? 'text-text border-gold-dark font-semibold' : 'text-muted border-transparent hover:text-text'}`}
        >
          <div className="w-[7px] h-[7px] rounded-full bg-gold flex-shrink-0" />
          Quadro de Skills
        </button>
        <button 
          onClick={() => setActiveTab('flow')}
          className={`font-dm text-[13px] font-medium px-[18px] py-5 bg-none cursor-pointer border-b-2 transition-all flex items-center gap-[7px] whitespace-nowrap mb-[-1px] ${activeTab === 'flow' ? 'text-text border-gold-dark font-semibold' : 'text-muted border-transparent hover:text-text'}`}
        >
          <div className="w-[7px] h-[7px] rounded-full bg-gold flex-shrink-0" />
          Atribuição de Projetos
        </button>
        
        <AnimatePresence>
          {showSaveIndicator && (
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="ml-auto text-[11px] text-muted px-3 py-1 rounded-full bg-gold-light border border-[#e8d88a] flex-shrink-0"
            >
              ✓ Guardado
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main className="relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-muted">
            <Loader2 className="animate-spin mb-4" size={40} />
            <p className="font-syne font-bold">A carregar dados do Supabase...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
            <div className="bg-red-50 border border-red-200 rounded-2xl p-8 max-w-md">
              <AlertCircle className="text-red-500 mx-auto mb-4" size={48} />
              <h2 className="font-syne font-bold text-xl text-red-900 mb-2">Erro de Ligação</h2>
              <p className="text-red-700 mb-6">{error}</p>
              <button 
                onClick={fetchData}
                className="font-syne font-bold text-xs px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center gap-2 mx-auto"
              >
                <RotateCcw size={14} /> Tentar Novamente
              </button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'skills' ? (
            <motion.div 
              key="skills"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-9 pb-15"
            >
              <div className="flex items-end justify-between mb-7 flex-wrap gap-4">
                <div>
                  <h1 className="font-syne text-[28px] font-extrabold leading-tight">
                    Quadro de <em className="not-italic bg-gold px-1.5 rounded">Skills</em>
                  </h1>
                  <p className="mt-1.5 text-[13px] text-muted">
                    Clica em qualquer célula para alternar o nível · As alterações refletem-se automaticamente no fluxo
                  </p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button 
                    onClick={() => setSkillModal({ open: true, index: null })}
                    className="font-syne text-[11px] font-bold tracking-[0.06em] px-4 py-2.5 rounded-lg border-[1.5px] border-border bg-surface text-text cursor-pointer transition-all hover:border-text hover:-translate-y-0.5 hover:shadow-md flex items-center gap-1.5"
                  >
                    <Plus size={14} /> Skill
                  </button>
                  <button 
                    onClick={() => setPersonModal({ open: true, person: null })}
                    className="font-syne text-[11px] font-bold tracking-[0.06em] px-4 py-2.5 rounded-lg border-[1.5px] border-border bg-surface text-text cursor-pointer transition-all hover:border-text hover:-translate-y-0.5 hover:shadow-md flex items-center gap-1.5"
                  >
                    <UserPlus size={14} /> Pessoa
                  </button>
                  <button 
                    onClick={() => setActiveTab('flow')}
                    className="font-syne text-[11px] font-bold tracking-[0.06em] px-4 py-2.5 rounded-lg border-[1.5px] border-gold-dark bg-gold text-text cursor-pointer transition-all hover:border-text hover:-translate-y-0.5 hover:shadow-md flex items-center gap-1.5"
                  >
                    Ir para Fluxo <ArrowRight size={14} />
                  </button>
                </div>
              </div>

              <div className="flex gap-5 mb-5 flex-wrap">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <div className="w-[18px] h-[18px] rounded-full bg-gold" /> Nível Alto
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <div className="w-[18px] h-[18px] rounded-full bg-[#d4d0f8] border-2 border-[#8b7cf8]" /> Em Aprendizagem
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <div className="w-[18px] h-[18px] rounded-full bg-transparent border-2 border-dashed border-border" /> Sem skill
                </div>
                <div className="text-[11px] text-muted italic ml-auto">
                  Clica para ciclar: Nenhuma → Alto → Aprendizagem → Nenhuma
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl shadow-xl border border-border bg-surface">
                <table className="w-full min-w-[900px] border-collapse">
                  <thead>
                    <tr>
                      <th className="bg-[#fafaf6] p-3.5 px-5 font-syne text-[11px] font-bold tracking-widest uppercase text-muted border-b border-r-2 border-border text-left min-w-[140px]">
                        Pessoa
                      </th>
                      {skills.map((sk, i) => (
                        <th 
                          key={sk} 
                          className="bg-[#fafaf6] p-3.5 px-2.5 font-syne text-[11px] font-bold tracking-widest uppercase text-muted border-b border-r border-border text-center relative"
                        >
                          <button 
                            onClick={() => setSkillModal({ open: true, index: i })}
                            className="block text-[10px] leading-tight max-w-[80px] mx-auto text-center break-words whitespace-normal hover:text-text cursor-pointer"
                          >
                            {sk}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {team.map(person => (
                      <tr key={person.id} className="border-b border-border last:border-none transition-colors hover:bg-[#fafaf6]">
                        <td className="p-2.5 px-5 border-r-2 border-border text-left min-w-[140px]">
                          <button 
                            onClick={() => setPersonModal({ open: true, person })}
                            className="font-syne font-bold text-[13px] block hover:text-gold-dark text-left"
                          >
                            {person.name}
                          </button>
                          <div className="text-[11px] text-muted mt-0.5">{person.role}</div>
                        </td>
                        {skills.map(sk => {
                          const lvl = person.skills[sk] || 'none';
                          return (
                            <td key={sk} className="p-2 border-r border-border text-center align-middle">
                              <button 
                                onClick={() => handleCycleSkill(person.id, sk)}
                                className={`skill-cell ${lvl}`}
                                title={lvl === 'expert' ? 'Nível Alto → Aprendizagem' : lvl === 'learning' ? 'Aprendizagem → Nenhuma' : 'Nenhuma → Nível Alto'}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button 
                  onClick={() => setPersonModal({ open: true, person: null })}
                  className="flex items-center gap-2 p-3.5 px-5 text-xs text-muted cursor-pointer transition-all border-t border-border bg-[#fafaf6] w-full font-dm hover:bg-gold-light hover:text-text"
                >
                  <Plus size={14} /> Adicionar pessoa
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="flow"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-9 pb-15 max-w-[860px] mx-auto"
            >
              <div className="flex items-end justify-between mb-6 flex-wrap gap-4">
                <div>
                  <h1 className="font-syne text-[28px] font-extrabold leading-tight">
                    Fluxo de <em className="not-italic bg-gold px-1.5 rounded">Atribuição</em>
                  </h1>
                  <p className="mt-1.5 text-[13px] text-muted">
                    Baseado nas skills atuais da equipa
                  </p>
                </div>
              </div>

              <div className="flex bg-surface border border-border rounded-xl overflow-hidden shadow-md mb-7">
                {[
                  { n: 1, label: 'Tipo' },
                  { n: 2, label: 'Detalhe' },
                  { n: 3, label: 'Nível' },
                  { n: 4, label: 'Resultado' }
                ].map(step => (
                  <div 
                    key={step.n}
                    className={`flex-1 p-3 text-center text-[11px] font-medium border-r border-border last:border-none transition-all ${flowStep === step.n ? 'bg-gold text-text font-bold' : flowStep > step.n ? 'bg-gold-light text-gold-dark' : 'text-muted'}`}
                  >
                    <span className="block font-syne text-base font-extrabold">{step.n}</span>
                    {step.label}
                  </div>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {flowStep === 1 && (
                  <motion.div 
                    key="step1"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="bg-surface border border-border rounded-2xl p-8 shadow-md"
                  >
                    <div className="text-[11px] tracking-[0.15em] uppercase text-muted mb-2.5">Passo 1 de 3</div>
                    <h2 className="font-syne text-[21px] font-bold mb-5.5">Que tipo de projeto chegou?</h2>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2.5">
                      {TYPE_DEFS.map(t => (
                        <button 
                          key={t.id}
                          onClick={() => flowSelectType(t.id)}
                          className="bg-bg border-2 border-border rounded-xl p-3.5 cursor-pointer text-left transition-all font-dm text-[13px] text-text leading-tight hover:border-gold hover:bg-gold-light hover:-translate-y-0.5"
                        >
                          <span className="text-xl mb-1 block">{t.icon}</span>
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {flowStep === 2 && (
                  <motion.div 
                    key="step2"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="bg-surface border border-border rounded-2xl p-8 shadow-md"
                  >
                    <div className="text-[11px] tracking-[0.15em] uppercase text-muted mb-2.5">Passo 2 de 3</div>
                    <h2 className="font-syne text-[21px] font-bold mb-5.5">Qual é a necessidade principal?</h2>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2.5">
                      {(() => {
                        const typeDef = TYPE_DEFS.find(t => t.id === flowState.type);
                        const categorySkills = skills.filter(sk => (SKILL_CATEGORIES[sk] || 'other') === flowState.type);
                        const allRelevant = [...new Set([...(typeDef?.skills.filter(s => skills.includes(s)) || []), ...categorySkills])];
                        
                        if (allRelevant.length === 0) {
                          return <div className="col-span-full text-[13px] text-muted italic p-3.5 bg-bg rounded-lg border border-dashed border-border">Nenhuma skill mapeada para este tipo. Adiciona skills no Quadro.</div>;
                        }

                        return (
                          <>
                            {allRelevant.map(sk => (
                              <button 
                                key={sk}
                                onClick={() => flowSelectSubtype(sk, [sk])}
                                className="bg-bg border-2 border-border rounded-xl p-3.5 cursor-pointer text-left transition-all font-dm text-[13px] text-text leading-tight hover:border-gold hover:bg-gold-light hover:-translate-y-0.5"
                              >
                                <span className="text-xl mb-1 block">●</span>
                                {sk}
                              </button>
                            ))}
                            <button 
                              onClick={() => flowSelectSubtype(`${typeDef?.label} (geral)`, allRelevant)}
                              className="bg-bg border-2 border-border rounded-xl p-3.5 cursor-pointer text-left transition-all font-dm text-[13px] text-text leading-tight hover:border-gold hover:bg-gold-light hover:-translate-y-0.5"
                            >
                              <span className="text-xl mb-1 block">🔀</span>
                              Combinado / Geral
                            </button>
                          </>
                        );
                      })()}
                    </div>
                    <div className="flex gap-2.5 mt-6">
                      <button onClick={() => setFlowStep(1)} className="font-syne font-semibold text-[12px] px-5 py-2.5 rounded-lg border-[1.5px] border-border bg-transparent text-muted cursor-pointer transition-all hover:border-text hover:text-text flex items-center gap-1.5">
                        <ChevronLeft size={14} /> Voltar
                      </button>
                    </div>
                  </motion.div>
                )}

                {flowStep === 3 && (
                  <motion.div 
                    key="step3"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="bg-surface border border-border rounded-2xl p-8 shadow-md"
                  >
                    <div className="text-[11px] tracking-[0.15em] uppercase text-muted mb-2.5">Passo 3 de 3</div>
                    <h2 className="font-syne text-[21px] font-bold mb-5.5">Nível de exigência do projeto?</h2>
                    <div className="flex gap-3 flex-wrap">
                      <button 
                        onClick={() => flowSelectLevel('expert')}
                        className="flex-1 min-w-[160px] border-2 border-border rounded-xl p-4.5 cursor-pointer bg-bg font-dm transition-all text-left hover:-translate-y-0.5 hover:shadow-md hover:border-gold-dark hover:bg-gold"
                      >
                        <div className="font-syne font-bold text-[15px] mb-1">🟡 Nível Alto</div>
                        <div className="text-xs text-muted leading-tight">Cliente exigente, entrega crítica. Precisa da melhor pessoa disponível.</div>
                      </button>
                      <button 
                        onClick={() => flowSelectLevel('learning')}
                        className="flex-1 min-w-[160px] border-2 border-border rounded-xl p-4.5 cursor-pointer bg-bg font-dm transition-all text-left hover:-translate-y-0.5 hover:shadow-md hover:border-blue hover:bg-blue-light"
                      >
                        <div className="font-syne font-bold text-[15px] mb-1">🔵 Em Aprendizagem</div>
                        <div className="text-xs text-muted leading-tight">Projeto com margem para crescimento. Oportunidade de desenvolvimento.</div>
                      </button>
                    </div>
                    <div className="flex gap-2.5 mt-6">
                      <button onClick={() => setFlowStep(2)} className="font-syne font-semibold text-[12px] px-5 py-2.5 rounded-lg border-[1.5px] border-border bg-transparent text-muted cursor-pointer transition-all hover:border-text hover:text-text flex items-center gap-1.5">
                        <ChevronLeft size={14} /> Voltar
                      </button>
                    </div>
                  </motion.div>
                )}

                {flowStep === 4 && recommendation && (
                  <motion.div 
                    key="step4"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                  >
                    <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl">
                      <div className="bg-gold p-5.5 px-7 flex items-center gap-3.5">
                        <div className="text-[32px]">✅</div>
                        <div>
                          <h2 className="font-syne text-xl font-extrabold m-0">Atribuição Recomendada</h2>
                          <p className="text-xs text-gold-dark mt-0.5">Baseado nas skills atuais de {team.length} pessoas</p>
                        </div>
                      </div>
                      <div className="p-6.5 px-7">
                        <div className="bg-bg border border-border rounded-xl p-4.5 mb-5.5">
                          <div className="text-[10px] tracking-[0.15em] uppercase text-muted mb-2.5">Fluxo de Decisão</div>
                          {[
                            `Projeto entra → triagem inicial pelo gestor`,
                            `Tipo: ${TYPE_DEFS.find(t => t.id === flowState.type)?.label} → Skill: ${flowState.subtype}`,
                            `Skills necessárias: ${flowState.reqSkills.join(', ')}`,
                            `Exigência: ${flowState.level === 'expert' ? 'Alta — melhor disponível' : 'Aprendizagem — crescimento'}`,
                            recommendation.lead ? `Lead recomendado: ${recommendation.lead.name}` : 'Sem match direto — rever com equipa'
                          ].map((txt, i) => (
                            <div key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed py-1">
                              <div className="w-5 h-5 rounded-full bg-gold font-syne font-extrabold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">{i+1}</div>
                              <div dangerouslySetInnerHTML={{ __html: txt.replace(/(.*: )?(.*)/, '$1<strong>$2</strong>') }} />
                            </div>
                          ))}
                        </div>

                        <div className="mb-6">
                          <div className="text-[10px] tracking-[0.15em] uppercase text-muted mb-3">🎯 Lead recomendado</div>
                          {recommendation.lead ? (
                            <div className="flex items-center gap-3.5 p-3 px-4 rounded-xl border-[1.5px] border-gold-dark bg-gold-light">
                              <div className="w-9.5 h-9.5 rounded-full flex items-center justify-center font-syne font-extrabold text-xs flex-shrink-0 text-white" style={{ background: recommendation.lead.color }}>
                                {recommendation.lead.initials}
                              </div>
                              <div className="flex-1">
                                <div className="font-syne font-bold text-sm">{recommendation.lead.name}</div>
                                <div className="text-[11px] text-muted mb-1">{recommendation.lead.role}</div>
                                <div className="flex flex-wrap gap-1">
                                  {Object.keys(recommendation.lead.skills).slice(0, 6).map(sk => {
                                    const isMatch = flowState.reqSkills.includes(sk);
                                    const lvl = recommendation.lead?.skills[sk];
                                    return (
                                      <span key={sk} className={`text-[10px] px-1.5 py-0.5 rounded-full border ${isMatch ? (lvl === 'expert' ? 'bg-gold border-gold-dark font-semibold' : 'bg-[#ddd6fe] border-[#8b5cf6]') : 'bg-black/5 border-black/10'}`}>
                                        {sk}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                              <span className="text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full bg-gold text-gold-dark ml-auto">Lead</span>
                            </div>
                          ) : (
                            <div className="text-[13px] text-muted italic p-3.5 bg-bg rounded-lg border border-dashed border-border">Nenhum match direto. Considera adicionar skills no Quadro ou dividir o projeto.</div>
                          )}
                        </div>

                        {recommendation.supports.length > 0 && (
                          <div className="mb-6">
                            <div className="text-[10px] tracking-[0.15em] uppercase text-muted mb-3">🤝 Suporte / Colaboração</div>
                            <div className="flex flex-col gap-2">
                              {recommendation.supports.map(p => (
                                <div key={p.id} className="flex items-center gap-3.5 p-3 px-4 rounded-xl border-[1.5px] border-border bg-bg">
                                  <div className="w-9.5 h-9.5 rounded-full flex items-center justify-center font-syne font-extrabold text-xs flex-shrink-0 text-white" style={{ background: p.color }}>
                                    {p.initials}
                                  </div>
                                  <div className="flex-1">
                                    <div className="font-syne font-bold text-sm">{p.name}</div>
                                    <div className="text-[11px] text-muted mb-1">{p.role}</div>
                                    <div className="flex flex-wrap gap-1">
                                      {Object.keys(p.skills).slice(0, 6).map(sk => {
                                        const isMatch = flowState.reqSkills.includes(sk);
                                        const lvl = p.skills[sk];
                                        return (
                                          <span key={sk} className={`text-[10px] px-1.5 py-0.5 rounded-full border ${isMatch ? (lvl === 'expert' ? 'bg-gold border-gold-dark font-semibold' : 'bg-[#ddd6fe] border-[#8b5cf6]') : 'bg-black/5 border-black/10'}`}>
                                            {sk}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full bg-blue-light text-blue ml-auto">Suporte</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="text-[10px] tracking-[0.15em] uppercase text-muted mb-3">📋 Próximos passos</div>
                          <div className="text-[13.5px] leading-[1.85] text-[#444]">
                            1. Gestor confirma disponibilidade com <strong>{recommendation.lead ? recommendation.lead.name : 'a equipa'}</strong><br />
                            2. Brief detalhado enviado ao lead (prazo, entregáveis, cliente)<br />
                            3. {recommendation.supports.length > 0 ? <strong>{recommendation.supports[0].name}</strong> : 'Monitorizar carga da equipa'} disponível como suporte<br />
                            4. Check-in de progresso a meio do projeto<br />
                            5. Revisão final antes de envio ao cliente
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2.5 mt-6">
                      <button onClick={flowRestart} className="font-syne font-bold text-[12px] px-5.5 py-2.5 rounded-lg border-none bg-text text-gold cursor-pointer transition-all hover:bg-[#333] hover:-translate-y-0.5 flex items-center gap-1.5">
                        <RotateCcw size={14} /> Novo projeto
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {personModal.open && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-5">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPersonModal({ open: false, person: null })}
              className="absolute inset-0 bg-black/40"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="relative bg-surface rounded-2xl p-8 max-w-[420px] w-full shadow-2xl"
            >
              <h3 className="font-syne text-lg font-bold mb-5">{personModal.person ? `Editar ${personModal.person.name}` : 'Adicionar Pessoa'}</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleSavePerson(
                  formData.get('name') as string,
                  formData.get('role') as string,
                  formData.get('color') as string
                );
              }}>
                <div className="mb-4">
                  <label className="text-[11px] tracking-widest uppercase text-muted block mb-1.5">Nome</label>
                  <input 
                    name="name"
                    type="text" 
                    defaultValue={personModal.person?.name || ''}
                    placeholder="ex: Ana Costa"
                    required
                    className="w-full p-2.5 border-[1.5px] border-border rounded-lg font-dm text-sm bg-bg text-text focus:outline-none focus:border-gold-dark transition-colors"
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] tracking-widest uppercase text-muted block mb-1.5">Função / Role</label>
                  <input 
                    name="role"
                    type="text" 
                    defaultValue={personModal.person?.role || ''}
                    placeholder="ex: Designer"
                    required
                    className="w-full p-2.5 border-[1.5px] border-border rounded-lg font-dm text-sm bg-bg text-text focus:outline-none focus:border-gold-dark transition-colors"
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] tracking-widest uppercase text-muted block mb-1.5">Cor (hex)</label>
                  <input 
                    name="color"
                    type="color" 
                    defaultValue={personModal.person?.color || '#3b6fd4'}
                    className="w-full h-10 p-1 border-[1.5px] border-border rounded-lg cursor-pointer bg-bg"
                  />
                </div>
                <div className="flex gap-2.5 mt-6 flex-wrap">
                  <button type="submit" className="font-syne font-bold text-[12px] px-5 py-2.5 bg-text text-gold border-none rounded-lg cursor-pointer transition-all hover:bg-[#333]">
                    Guardar
                  </button>
                  <button type="button" onClick={() => setPersonModal({ open: false, person: null })} className="font-dm text-[12px] px-4 py-2.5 bg-transparent text-muted border-[1.5px] border-border rounded-lg cursor-pointer">
                    Cancelar
                  </button>
                  {personModal.person && (
                    <button type="button" onClick={handleDeletePerson} className="text-[12px] px-4 py-2.5 bg-red-100 text-red-600 border-[1.5px] border-red-300 rounded-lg cursor-pointer font-dm ml-auto flex items-center gap-1.5">
                      <Trash2 size={14} /> Eliminar
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {skillModal.open && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-5">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSkillModal({ open: false, index: null })}
              className="absolute inset-0 bg-black/40"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="relative bg-surface rounded-2xl p-8 max-w-[420px] w-full shadow-2xl"
            >
              <h3 className="font-syne text-lg font-bold mb-5">{skillModal.index !== null ? 'Editar Skill' : 'Adicionar Skill'}</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleSaveSkill(
                  formData.get('name') as string,
                  formData.get('category') as string
                );
              }}>
                <div className="mb-4">
                  <label className="text-[11px] tracking-widest uppercase text-muted block mb-1.5">Nome da Skill</label>
                  <input 
                    name="name"
                    type="text" 
                    defaultValue={skillModal.index !== null ? skills[skillModal.index] : ''}
                    placeholder="ex: SEO / Analytics"
                    required
                    className="w-full p-2.5 border-[1.5px] border-border rounded-lg font-dm text-sm bg-bg text-text focus:outline-none focus:border-gold-dark transition-colors"
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] tracking-widest uppercase text-muted block mb-1.5">Categoria (para o fluxo)</label>
                  <input 
                    name="category"
                    type="text" 
                    defaultValue={skillModal.index !== null ? SKILL_CATEGORIES[skills[skillModal.index]] || '' : ''}
                    placeholder="ex: digital, social, copy, design…"
                    className="w-full p-2.5 border-[1.5px] border-border rounded-lg font-dm text-sm bg-bg text-text focus:outline-none focus:border-gold-dark transition-colors"
                  />
                </div>
                <div className="flex gap-2.5 mt-6 flex-wrap">
                  <button type="submit" className="font-syne font-bold text-[12px] px-5 py-2.5 bg-text text-gold border-none rounded-lg cursor-pointer transition-all hover:bg-[#333]">
                    Guardar
                  </button>
                  <button type="button" onClick={() => setSkillModal({ open: false, index: null })} className="font-dm text-[12px] px-4 py-2.5 bg-transparent text-muted border-[1.5px] border-border rounded-lg cursor-pointer">
                    Cancelar
                  </button>
                  {skillModal.index !== null && (
                    <button type="button" onClick={handleDeleteSkill} className="text-[12px] px-4 py-2.5 bg-red-100 text-red-600 border-[1.5px] border-red-300 rounded-lg cursor-pointer font-dm ml-auto flex items-center gap-1.5">
                      <Trash2 size={14} /> Eliminar
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
