import 'server-only';
import type { Papel } from '@valtrio/dominio';
import type { ClienteSupabase } from '@/lib/supabase/servidor';

export interface Membro {
  vinculo_id: string;
  conta_id: string;
  nome: string;
  email: string | null;
  estado: 'ativo' | 'desativado';
  papeis: Papel[];
  filiais: string[];
  restrito_a_filiais: boolean;
}

export interface Filial {
  id: string;
  nome: string;
  estado: 'ativa' | 'arquivada';
}

export async function carregarEquipe(supabase: ClienteSupabase, escritorio: string) {
  const [equipe, filiais] = await Promise.all([
    supabase.rpc('listar_equipe'),
    supabase.from('filiais').select('id, nome, estado').eq('escritorio_id', escritorio).order('nome'),
  ]);
  return {
    membros: (equipe.data ?? []) as Membro[],
    filiais: (filiais.data ?? []) as Filial[],
  };
}
