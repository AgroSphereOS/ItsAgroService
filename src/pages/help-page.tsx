import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronDown, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { allAreas, allRoutes, routeFor } from '../config/navigation';
import { useUsuario } from '../providers/auth-provider';
import { podeAcessarTela } from '../config/access';
import { relocationGuide } from '../config/legacy-routes';
import type { ShellContext } from '../types/platform';
import { PageHeading } from '../components/ui/page-heading';
import { Button } from '../components/ui/button';
import { EmptyState } from '../components/ui/states';
import { cn } from '../utils/cn';
import { normalizeSearch } from '../utils/search';

const questions = [
  { id: 'scope', title: 'Como a navega\u00e7\u00e3o foi organizada?', answer: 'Cada fun\u00e7\u00e3o pertence a uma \u00fanica \u00e1rea: Gest\u00e3o, Opera\u00e7\u00f5es, Financeiro, Pessoas e parceiros, Patrim\u00f4nio ou Relat\u00f3rios. Ao abrir uma \u00e1rea, o menu mostra apenas suas p\u00e1ginas. N\u00e3o existem mais os grupos paralelos Ecossistema, Financeiro Base e Administra\u00e7\u00e3o.' },
  { id: 'storage', title: 'Onde minhas prefer\u00eancias ficam salvas?', answer: 'Tema, acessos recentes e prefer\u00eancias de tela ficam no seu navegador. Os cadastros ficam no banco de dados da empresa e s\u00e3o sincronizados conforme o seu perfil. Ao sair, os dados de trabalho baixados s\u00e3o apagados deste navegador.' },
  { id: 'themes', title: 'Onde ficam as prefer\u00eancias e os usu\u00e1rios?', answer: 'Em Configura\u00e7\u00f5es, na parte inferior do menu. Ali ficam Apar\u00eancia, Workspace, Prefer\u00eancias de notifica\u00e7\u00e3o, Usu\u00e1rios e acessos, Hist\u00f3rico de atividades e Biblioteca de interface. Colaboradores continuam separados dos usu\u00e1rios do sistema, em Pessoas e parceiros.' },
  { id: 'commands', title: 'Como funciona a busca por comandos?', answer: 'Pressione Ctrl + K no Windows ou Linux, ou Cmd + K no Mac. Digite uma p\u00e1gina ou a\u00e7\u00e3o, navegue com as setas e pressione Enter para selecionar. A busca reconhece palavras com ou sem acentos.' },
  { id: 'enterprise', title: 'Por que n\u00e3o vejo algumas \u00e1reas?', answer: 'Cada pessoa entra com o pr\u00f3prio e-mail e senha, e o menu mostra apenas as fun\u00e7\u00f5es do seu perfil: Ger\u00eancia, Funcion\u00e1rio ou Cliente. Telas marcadas como Somente leitura podem ser consultadas, mas n\u00e3o alteradas. Se precisar de outro acesso, fale com a ger\u00eancia.' },
  { id: 'finance', title: 'Qual a diferen\u00e7a entre bancos, contas e categorias?', answer: 'Institui\u00e7\u00f5es banc\u00e1rias \u00e9 o cat\u00e1logo de bancos e seus c\u00f3digos. Contas banc\u00e1rias cont\u00e9m as contas da empresa e os saldos. Categorias de despesa re\u00fane as rubricas e comprovantes que antes apareciam como Contas a Pagar; n\u00e3o representa uma lista de pagamentos. Tudo fica dentro de Financeiro.' },
  { id: 'integra', title: 'Onde encontro as duas telas que se chamavam Integra?', answer: 'Em Opera\u00e7\u00f5es, Fluxo documental apresenta os indicadores de cargas e tempos. Regras documentais configura os tipos de arquivo e as pend\u00eancias. Os nomes agora distinguem acompanhamento de configura\u00e7\u00e3o.' },
  { id: 'accessibility', title: 'Posso usar a plataforma com o teclado?', answer: 'Sim. Use Tab para avan\u00e7ar entre os controles, Enter ou Espa\u00e7o para ativ\u00e1-los, setas para navegar pelas abas e Esc para fechar janelas. Os modais mant\u00eam o foco dentro da janela e o devolvem ao controle anterior ao fechar.' },
];

export default function HelpPage() {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const { openIntro, openCommandPalette } = useOutletContext<ShellContext>();
  const navigate = useNavigate();
  const normalized = normalizeSearch(query);
  const filtered = questions.filter((item) => normalizeSearch(`${item.title} ${item.answer}`).includes(normalized));
  const { perfil } = useUsuario();
  const movedPages = relocationGuide.filter((item) => podeAcessarTela(perfil, item.screen)).map((item) => {
    const page = allRoutes.find((page) => page.id === item.screen)!;
    const area = allAreas.find((area) => area.id === page.areaId)!;
    return { ...item, page, area };
  }).filter((item) => normalizeSearch(`${item.before} ${item.page.label} ${item.area.label} ${item.detail}`).includes(normalized));

  return <>
    <PageHeading title="Central de ajuda" description={'Onde fica cada fun\u00e7\u00e3o, atalhos e respostas r\u00e1pidas.'}
      action={<Button variant="secondary" size="sm" onClick={openIntro}><Sparkles size={15} />Conhecer a plataforma</Button>} />
    <div className="help-intro"><span className="eyebrow">UM LUGAR CERTO PARA CADA TAREFA</span><h2>Mesmas fun&ccedil;&otilde;es. Caminhos mais claros.</h2><p>Procure pelo nome que voc&ecirc; j&aacute; conhece e veja onde a fun&ccedil;&atilde;o est&aacute; agora.</p>
      <div className="search-input guide-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: tesouraria, financeiro base, Integra..." aria-label="Buscar no guia de navegacao" /></div>
    </div>
    <section className="navigation-guide" aria-label="Onde ficaram as funcoes">
      <div className="guide-table-heading"><span>Antes</span><span>Agora, em um s&oacute; lugar</span></div>
      {movedPages.map((item) => <Link key={item.before} to={item.page.path} className="guide-destination">
        <span className="guide-before">{item.before}</span><span className="guide-after"><strong><span>{item.area.label}</span> / {item.page.label}</strong><small>{item.detail}</small></span><ArrowUpRight size={16} />
      </Link>)}
      {!movedPages.length && <EmptyState icon={Search} title={'Nenhuma mudan\u00e7a encontrada'} description={'Tente o nome antigo da tela ou a \u00e1rea que voc\u00ea procura.'}
        action={<Button variant="secondary" onClick={() => setQuery('')}>Limpar busca</Button>} />}
      <p className="guide-scope"><ShieldCheck size={16} />Os cadastros existentes continuam dispon&iacute;veis. Links antigos abrem automaticamente o novo endere&ccedil;o.</p>
    </section>
    <div className="section-heading help-faq-heading"><h2>Para trabalhar com mais clareza.</h2><p>Respostas r&aacute;pidas sobre a nova organiza&ccedil;&atilde;o.</p></div>
    <section className="faq-section" aria-label="Perguntas frequentes">
      {filtered.map((item) => <article className={cn('faq-item', expanded === item.id && 'faq-expanded')} key={item.id}>
        <h3><button type="button" className="faq-question" aria-expanded={expanded === item.id} aria-controls={`faq-${item.id}`} onClick={() => setExpanded(expanded === item.id ? null : item.id)}>{item.title}<ChevronDown size={18} strokeWidth={1.7} /></button></h3>
        <AnimatePresence initial={false}>{expanded === item.id && <motion.div id={`faq-${item.id}`} className="faq-answer" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}><p>{item.answer}</p></motion.div>}</AnimatePresence>
      </article>)}
      {!filtered.length && <EmptyState icon={Search} title="Nenhuma resposta encontrada" description="Tente outro termo. Por exemplo: temas, atalhos ou armazenamento."
        action={<Button variant="secondary" onClick={() => setQuery('')}>Limpar busca</Button>} />}
    </section>
    <section className="shortcuts-section"><div className="section-heading"><h2>Mais fluidez, direto do teclado.</h2><p>Atalhos pequenos. Uma diferen&ccedil;a no seu fluxo.</p></div>
      <div className="shortcut-row"><span>Abrir a busca de comandos</span><kbd>Ctrl / Cmd + K</kbd></div><div className="shortcut-row"><span>Fechar uma janela ou a busca</span><kbd>Esc</kbd></div><div className="shortcut-row"><span>Navegar entre controles</span><kbd>Tab</kbd></div>
      <div className="help-bottom-actions"><Button variant="secondary" onClick={openCommandPalette}><Search size={16} />Experimentar a busca</Button>{perfil === 'gerencia' && <Button variant="ghost" onClick={() => navigate(routeFor('components'))}>Explorar os componentes<ArrowRight size={15} /></Button>}</div>
    </section>
  </>;
}