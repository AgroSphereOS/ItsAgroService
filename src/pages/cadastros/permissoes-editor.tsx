/**
 * Editor da política de acessos (só Gerência): o que Funcionário e Cliente
 * podem ver e alterar, tela por tela, cadastro por cadastro e relatório por
 * relatório. Salvar grava no servidor e aplica na hora em toda a interface;
 * o servidor confere as mesmas regras em cada requisição.
 */
import { useMemo, useState } from 'react';
import { Lock, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { settingsArea, workAreas } from '../../config/navigation';
import {
  ENTIDADES_CONFIGURAVEIS, ENTIDADES_DA_TELA, PERFIL_ROTULO, PERFIS_RESTRITOS, RELATORIOS_CONFIGURAVEIS, TELAS_COMUNS, TELAS_SO_GERENCIA,
  politicaAcesso, type NivelAcesso, type PerfilRestrito, type PoliticaAcesso,
} from '../../config/access';
import { useAuth } from '../../providers/auth-provider';
import { useToast } from '../../providers/toast-provider';
import type { ScreenId } from '../../types/platform';

type Nivel = NivelAcesso | 'nenhum';
const NIVEIS: Array<{ valor: Nivel; rotulo: string }> = [
  { valor: 'nenhum', rotulo: 'Sem acesso' },
  { valor: 'ver', rotulo: 'Consulta' },
  { valor: 'editar', rotulo: 'Edita' },
];

const clonar = (p: PoliticaAcesso): PoliticaAcesso => JSON.parse(JSON.stringify(p));
const igual = (a: PoliticaAcesso, b: PoliticaAcesso) => JSON.stringify(a) === JSON.stringify(b);
const ROTULO_ENTIDADE = Object.fromEntries(ENTIDADES_CONFIGURAVEIS.map((e) => [e.id, e.rotulo]));

function nivelEntidade(p: PoliticaAcesso, perfil: PerfilRestrito, id: string): Nivel {
  if (p.escrita[perfil].includes(id)) return 'editar';
  return p.leitura[perfil].includes(id) ? 'ver' : 'nenhum';
}

function definirEntidade(p: PoliticaAcesso, perfil: PerfilRestrito, id: string, nivel: Nivel) {
  p.leitura[perfil] = p.leitura[perfil].filter((x) => x !== id);
  p.escrita[perfil] = p.escrita[perfil].filter((x) => x !== id);
  if (nivel !== 'nenhum') p.leitura[perfil].push(id);
  if (nivel === 'editar') p.escrita[perfil].push(id);
}

const PESO: Record<Nivel, number> = { nenhum: 0, ver: 1, editar: 2 };

function Seletor({ nome, valor, aoMudar, rotulo }: { nome: string; valor: Nivel; aoMudar: (n: Nivel) => void; rotulo: string }) {
  return (
    <div className="perm-seletor" role="radiogroup" aria-label={rotulo}>
      {NIVEIS.map((n) => (
        <label key={n.valor} className={`perm-opcao perm-${n.valor}${valor === n.valor ? ' is-ativo' : ''}`}>
          <input type="radio" name={nome} value={n.valor} checked={valor === n.valor} onChange={() => aoMudar(n.valor)} />
          {n.rotulo}
        </label>
      ))}
    </div>
  );
}

export function EditorPermissoes() {
  const { salvarPolitica } = useAuth();
  const { toast } = useToast();
  const [salva, setSalva] = useState<PoliticaAcesso>(() => clonar(politicaAcesso()));
  const [rascunho, setRascunho] = useState<PoliticaAcesso>(() => clonar(politicaAcesso()));
  const [perfil, setPerfil] = useState<PerfilRestrito>('funcionario');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirmarPadrao, setConfirmarPadrao] = useState(false);
  const alterado = !igual(salva, rascunho);

  const areas = useMemo(() => [...workAreas, settingsArea].map((area) => ({
    id: area.id,
    label: area.label,
    paginas: area.sections.flatMap((s) => s.pages).filter((p) => !TELAS_COMUNS.includes(p.id) && !(TELAS_SO_GERENCIA as readonly string[]).includes(p.id)),
  })).filter((a) => a.paginas.length > 0), []);

  const grupos = useMemo(() => {
    const mapa = new Map<string, typeof ENTIDADES_CONFIGURAVEIS[number][]>();
    for (const e of ENTIDADES_CONFIGURAVEIS) mapa.set(e.grupo, [...(mapa.get(e.grupo) ?? []), e]);
    return [...mapa.entries()];
  }, []);

  const mudarTela = (tela: ScreenId, nivel: Nivel) => {
    const p = clonar(rascunho);
    if (nivel === 'nenhum') delete p.telas[perfil][tela]; else p.telas[perfil][tela] = nivel;
    // Os dados da tela acompanham: nível do cadastro = maior nível entre as telas que o mostram.
    const ajustados: string[] = [];
    for (const id of ENTIDADES_DA_TELA[tela] ?? []) {
      const maior = Object.entries(ENTIDADES_DA_TELA).reduce<Nivel>((acc, [t, ids]) => {
        if (!ids?.includes(id)) return acc;
        const n: Nivel = p.telas[perfil][t as ScreenId] ?? 'nenhum';
        return PESO[n] > PESO[acc] ? n : acc;
      }, 'nenhum');
      if (nivelEntidade(p, perfil, id) !== maior) { definirEntidade(p, perfil, id, maior); ajustados.push(ROTULO_ENTIDADE[id] ?? id); }
    }
    setAviso(ajustados.length ? `Cadastros ajustados junto: ${ajustados.join(', ')}.` : '');
    setRascunho(p);
  };

  const mudarEntidade = (id: string, nivel: Nivel) => {
    const p = clonar(rascunho);
    definirEntidade(p, perfil, id, nivel);
    setAviso('');
    setRascunho(p);
  };

  const alternarRelatorio = (id: string) => {
    const p = clonar(rascunho);
    const lista = p.relatorios[perfil];
    p.relatorios[perfil] = lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
    setRascunho(p);
  };

  const gravar = async (politica: PoliticaAcesso | null) => {
    setSalvando(true);
    try {
      const nova = await salvarPolitica(politica);
      setSalva(clonar(nova));
      setRascunho(clonar(nova));
      setAviso('');
      toast({ title: politica ? 'Permissões salvas' : 'Padrão restaurado', description: 'Já valem para todos os usuários. Quem estiver logado vê a mudança ao recarregar.' });
    } catch (erro) {
      toast({ title: 'Não foi possível salvar', description: erro instanceof Error ? erro.message : 'Tente novamente.', kind: 'error' });
    } finally {
      setSalvando(false);
    }
  };

  const telasLiberadas = Object.keys(rascunho.telas[perfil]).length;
  const cadastrosEditaveis = rascunho.escrita[perfil].length;

  return (
    <section className="perm-editor" aria-labelledby="perm-titulo">
      <div className="perm-cabecalho">
        <div>
          <h2 id="perm-titulo">Permissões por perfil</h2>
          <p>Defina o que cada perfil consulta e altera. Vale no menu, nas telas, nas fichas e no servidor.</p>
        </div>
        <div className="perm-abas" role="tablist" aria-label="Perfil">
          {PERFIS_RESTRITOS.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={perfil === p} className={`perm-aba${perfil === p ? ' is-ativa' : ''}`} onClick={() => { setPerfil(p); setAviso(''); }}>
              {PERFIL_ROTULO[p]}
            </button>
          ))}
        </div>
      </div>

      <p className="perm-fixo"><ShieldCheck size={14} /> Gerência tem acesso total, sempre. Início, ajuda, notificações e aparência ficam com todos.
        <span><Lock size={12} /> Usuários, histórico e workspace são só da Gerência.</span></p>
      {perfil === 'cliente' && <p className="perm-alerta">Cliente vê somente as ordens de serviço da própria empresa. Os cadastros liberados aqui aparecem inteiros para ele.</p>}

      <div className="perm-resumo" aria-live="polite">
        <span><strong>{telasLiberadas}</strong> telas liberadas</span>
        <span><strong>{rascunho.leitura[perfil].length}</strong> cadastros visíveis</span>
        <span><strong>{cadastrosEditaveis}</strong> editáveis</span>
        <span><strong>{rascunho.relatorios[perfil].length}</strong> relatórios</span>
      </div>

      <div className="perm-colunas">
        <div className="perm-bloco">
          <h3>Telas</h3>
          {areas.map((area) => (
            <div key={area.id} className="perm-grupo">
              <h4>{area.label}</h4>
              {area.paginas.map((page) => (
                <div key={page.id} className="perm-linha" data-tela={page.id}>
                  <span>{page.label}</span>
                  <Seletor nome={`tela-${perfil}-${page.id}`} rotulo={`${page.label} para ${PERFIL_ROTULO[perfil]}`}
                    valor={rascunho.telas[perfil][page.id] ?? 'nenhum'} aoMudar={(n) => mudarTela(page.id, n)} />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="perm-bloco">
          <h3>Cadastros</h3>
          <p className="perm-nota">Vale em todos os lugares onde o cadastro aparece: listas, fichas, painéis e resumos. “Edita” inclui criar, alterar e excluir.</p>
          {aviso && <p className="perm-aviso" role="status">{aviso}</p>}
          {grupos.map(([grupo, itens]) => (
            <div key={grupo} className="perm-grupo">
              <h4>{grupo}</h4>
              {itens.map((e) => (
                <div key={e.id} className="perm-linha" data-entidade={e.id}>
                  <span>{e.rotulo}</span>
                  <Seletor nome={`ent-${perfil}-${e.id}`} rotulo={`${e.rotulo} para ${PERFIL_ROTULO[perfil]}`}
                    valor={nivelEntidade(rascunho, perfil, e.id)} aoMudar={(n) => mudarEntidade(e.id, n)} />
                </div>
              ))}
            </div>
          ))}

          <h3 className="perm-sub">Relatórios</h3>
          <div className="perm-relatorios">
            {RELATORIOS_CONFIGURAVEIS.map((r) => (
              <label key={r.id} className="perm-check">
                <input type="checkbox" checked={rascunho.relatorios[perfil].includes(r.id)} onChange={() => alternarRelatorio(r.id)} />
                {r.rotulo}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className={`perm-barra${alterado ? ' is-alterado' : ''}`}>
        <span>{alterado ? 'Alterações não salvas' : 'Tudo salvo'}</span>
        <div>
          <Button variant="ghost" size="sm" onClick={() => setConfirmarPadrao(true)} disabled={salvando}><RotateCcw size={14} /> Restaurar padrão</Button>
          <Button variant="secondary" size="sm" onClick={() => { setRascunho(clonar(salva)); setAviso(''); }} disabled={!alterado || salvando}>Descartar</Button>
          <Button size="sm" onClick={() => gravar(rascunho)} disabled={!alterado} loading={salvando}><Save size={14} /> Salvar permissões</Button>
        </div>
      </div>

      <ConfirmDialog open={confirmarPadrao} onClose={() => setConfirmarPadrao(false)} onConfirm={() => gravar(null)}
        title="Restaurar permissões de fábrica?" confirmLabel="Restaurar"
        description="Funcionário e Cliente voltam às permissões originais do sistema. Mudanças feitas aqui serão perdidas." />
    </section>
  );
}
