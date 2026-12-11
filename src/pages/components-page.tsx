import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Bell, Check, CircleHelp, Info, Layers2, MessageSquare, Search, ShieldCheck } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import type { ShellContext, ToastKind } from '../types/platform';
import { useWorkspace } from '../providers/workspace-provider';
import { useToast } from '../providers/toast-provider';
import { useNotifications } from '../providers/notification-provider';
import { PageHeading } from '../components/ui/page-heading';
import { Button, IconButton } from '../components/ui/button';
import { Tabs } from '../components/ui/tabs';
import { Tooltip } from '../components/ui/tooltip';
import { Modal } from '../components/ui/modal';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState, Loading, Skeleton } from '../components/ui/states';
import { Toggle } from '../components/ui/toggle';
import { DataTable } from '../components/ui/data-table/data-table';

type LibraryTab = 'interactions' | 'feedback' | 'datagrid' | 'states';
type StatePreview = 'empty' | 'loading' | 'skeleton' | 'error';

function ComponentPreview({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="component-preview"><h3>{title}</h3><p>{description}</p><div className="component-preview-content">{children}</div></section>;
}

export default function ComponentsPage() {
  const { openCommandPalette } = useOutletContext<ShellContext>();
  const { completeStep, preferences } = useWorkspace();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const [tab, setTab] = useState<LibraryTab>('interactions');
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState(false);
  const [demoToggle, setDemoToggle] = useState(true);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [preview, setPreview] = useState<StatePreview>('empty');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();
  const statesPanelId = `${panelId}-states`;

  useEffect(() => { completeStep('components'); }, [completeStep]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const runLoading = () => {
    if (timer.current) clearTimeout(timer.current);
    setButtonLoading(true);
    timer.current = setTimeout(() => {
      setButtonLoading(false); toast({ title: 'Carregamento conclu\u00eddo', description: 'Uma demonstra\u00e7\u00e3o do estado de um bot\u00e3o.' });
    }, 1500);
  };

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) { setMessageError(true); return; }
    setModalOpen(false); toast({ title: 'Mensagem de demonstra\u00e7\u00e3o', description: message.trim() }); setMessage('');
  };

  const demoToast = (kind: ToastKind) => {
    const labels: Record<ToastKind, string> = {
      success: 'Tudo certo por aqui.', info: 'Uma informa\u00e7\u00e3o importante.',
      warning: 'Este ponto merece sua aten\u00e7\u00e3o.', error: 'N\u00e3o foi poss\u00edvel concluir a a\u00e7\u00e3o.',
    };
    toast({ kind, title: labels[kind], description: 'Demonstra\u00e7\u00e3o do sistema de feedback do AgroSphere\'OS.' });
  };

  return <>
    <PageHeading title="Biblioteca de componentes" description="Uma linguagem consistente. Uma base pronta para evoluir."
      action={<span className="foundation-label"><Layers2 size={15} />Design system v0.1</span>} />
    <Tabs<LibraryTab> panelId={panelId} label="Categorias de componentes" value={tab} onChange={setTab} items={[
      { value: 'interactions', label: 'Interações' },
      { value: 'datagrid', label: 'Tabelas & Data Grid' },
      { value: 'feedback', label: 'Feedback' },
      { value: 'states', label: 'Estados de interface' },
    ]} />
    <div className="library-content" role="tabpanel" id={panelId} aria-labelledby={`${panelId}-tab-${tab}`}>
      {tab === 'interactions' && <>
        <div className="section-heading"><h2>Intera&ccedil;&otilde;es claras, do in&iacute;cio ao fim.</h2><p>Experimente os componentes. Todos os exemplos s&atilde;o locais.</p></div>
        <div className="component-grid">
          <ComponentPreview title="Modal" description={'Uma janela acess\u00edvel para formul\u00e1rios, detalhes e novas a\u00e7\u00f5es.'}>
            <Button variant="secondary" onClick={() => { setMessageError(false); setModalOpen(true); }}><MessageSquare size={16} />Abrir modal</Button>
          </ComponentPreview>
          <ComponentPreview title={'Confirma\u00e7\u00e3o'} description={'Um passo de seguran\u00e7a antes de uma a\u00e7\u00e3o importante.'}>
            <Button variant="secondary" onClick={() => setConfirmOpen(true)}><ShieldCheck size={16} />Testar confirma&ccedil;&atilde;o</Button>
          </ComponentPreview>
          <ComponentPreview title="Command Palette" description={'P\u00e1ginas e a\u00e7\u00f5es em uma busca preparada para expans\u00e3o.'}>
            <Button variant="secondary" onClick={openCommandPalette}><Search size={16} />Abrir busca</Button>
          </ComponentPreview>
        </div>
        <section className="library-controls"><div className="section-heading"><h2>O essencial bem resolvido.</h2><p>Bot&otilde;es, controles e ajuda contextual para o dia a dia.</p></div>
          <div className="control-demo-row"><span className="control-demo-label">Bot&otilde;es</span><div className="control-demo-actions">
            <Button onClick={() => demoToast('success')}>A&ccedil;&atilde;o prim&aacute;ria<Check size={15} /></Button>
            <Button variant="secondary" onClick={() => demoToast('info')}>Secund&aacute;ria</Button>
            <Button variant="ghost" onClick={() => demoToast('info')}>Discreta</Button>
            <Button variant="secondary" loading={buttonLoading} onClick={runLoading}>{buttonLoading ? 'Carregando' : 'Testar loading'}</Button>
            <Button variant="secondary" disabled>Desabilitada</Button>
          </div></div>
          <div className="control-demo-row"><span className="control-demo-label">Altern&acirc;ncia</span><div className="toggle-demo"><Toggle checked={demoToggle} onChange={setDemoToggle} label="Alternar exemplo de componente" /><span>{demoToggle ? 'Ativado' : 'Desativado'}</span></div></div>
          <div className="control-demo-row"><span className="control-demo-label">Tooltip</span><div className="tooltip-demo"><Tooltip content="A ajuda certa, no momento certo."><IconButton icon={CircleHelp} label="Exemplo de ajuda contextual" /></Tooltip><span>Passe o cursor ou use o teclado.</span></div></div>
        </section>
      </>}
      {tab === 'datagrid' && <>
        <div className="section-heading">
          <h2>Data Grid Corporativo & Tabelas Dinâmicas</h2>
          <p>
            Reengenharia completa das listagens: busca em tempo real, ordenação por coluna, seleção individual ou em lote, filtros por chips e paginação ergonômica.
          </p>
        </div>

        <div className="mt-4">
          <DataTable<{ id: string; code: string; title: string; category: string; status: string; date: string }>
            title="Demonstração do Data Grid"
            subtitle="Tabela interativa simulando os módulos de cadastros"
            columns={[
              { key: 'code', header: 'Código', width: '90px', render: (r) => <span className="id-badge">#{r.code}</span> },
              { key: 'title', header: 'Registro', render: (r) => <strong className="text-text font-medium text-xs">{r.title}</strong> },
              { key: 'category', header: 'Segmento', width: '150px', render: (r) => <span className="status-pill status-pill-neutral">{r.category}</span> },
              {
                key: 'status',
                header: 'Situação',
                width: '120px',
                render: (r) => (
                  <span className={`status-pill ${r.status === 'Ativo' ? 'status-pill-accent' : 'status-pill-amber'}`}>
                    <span className="status-indicator-dot" />
                    {r.status}
                  </span>
                )
              },
              { key: 'date', header: 'Atualização', width: '120px', render: (r) => <span className="text-xs text-muted font-mono">{r.date}</span> }
            ]}
            data={[
              { id: '1', code: '101', title: 'Amostragem Padrão Soja FOB MT', category: 'Inspeção de Grãos', status: 'Ativo', date: 'Hoje às 10:20' },
              { id: '2', code: '102', title: 'Terminal Intermodal Rondonópolis', category: 'Logística & Pátio', status: 'Ativo', date: 'Hoje às 09:45' },
              { id: '3', code: '103', title: 'Laudo de Umidade e Avariados #849', category: 'Laboratório Móvel', status: 'Em Análise', date: 'Ontem' },
              { id: '4', code: '104', title: 'Calador Pneumático Automático Callibra', category: 'Equipamento', status: 'Ativo', date: '04/10/2026' },
              { id: '5', code: '105', title: 'Certificação MAPA Exportação', category: 'Regulatório', status: 'Ativo', date: '01/10/2026' }
            ]}
            filters={[
              {
                key: 'status',
                label: 'Status',
                options: [
                  { label: 'Ativo', value: 'Ativo' },
                  { label: 'Em Análise', value: 'Em Análise' }
                ]
              }
            ]}
            onRowClick={(row) => {
              toast({ title: `Registro clicado: #${row.code}`, description: `${row.title} (${row.category})`, kind: 'info' });
            }}
          />
        </div>
      </>}

      {tab === 'feedback' && <>
        <div className="section-heading"><h2>Feedback que orienta.</h2><p>Mensagens breves para cada momento da intera&ccedil;&atilde;o.</p></div>
        {!preferences.notificationToasts && <p className="inline-notice"><Info size={16} />Os toasts est&atilde;o desativados. Ative-os em Prefer&ecirc;ncias para testar os exemplos.</p>}
        <div className="component-grid feedback-grid">
          {(['success', 'info', 'warning', 'error'] as const).map((kind) => <ComponentPreview key={kind}
            title={{ success: 'Sucesso', info: 'Informa\u00e7\u00e3o', warning: 'Aten\u00e7\u00e3o', error: 'Erro' }[kind]}
            description={{ success: 'Confirma uma a\u00e7\u00e3o conclu\u00edda.', info: 'Oferece contexto sem interromper.', warning: 'Sinaliza um ponto de aten\u00e7\u00e3o.', error: 'Explica quando algo n\u00e3o funciona.' }[kind]}>
            <Button variant="secondary" disabled={!preferences.notificationToasts} onClick={() => demoToast(kind)}>Exibir toast</Button>
          </ComponentPreview>)}
        </div>
        <section className="notification-demo-section"><div><h2>Uma central, al&eacute;m do instante.</h2><p>Notifica&ccedil;&otilde;es persistem neste navegador at&eacute; voc&ecirc; remov&ecirc;-las.</p></div>
          <Button variant="secondary" onClick={() => {
            addNotification({ title: 'Notifica\u00e7\u00e3o de demonstra\u00e7\u00e3o', description: 'Este exemplo foi criado na biblioteca de componentes. Voc\u00ea pode marc\u00e1-lo como lido ou remov\u00ea-lo na central.' });
            toast({ title: 'Notifica\u00e7\u00e3o criada', description: 'Confira o sino no header ou a central de notifica\u00e7\u00f5es.' });
          }}><Bell size={16} />Criar notifica&ccedil;&atilde;o local</Button>
        </section>
      </>}
      {tab === 'states' && <>
        <div className="section-heading"><h2>Cada estado tem uma resposta.</h2><p>Clareza mesmo quando n&atilde;o h&aacute; dados, uma a&ccedil;&atilde;o est&aacute; em curso ou algo falha.</p></div>
        <div className="state-preview-controls"><Tabs<StatePreview> panelId={statesPanelId} label="Estado da demonstracao" value={preview} onChange={setPreview}
          items={[{ value: 'empty', label: 'Vazio' }, { value: 'loading', label: 'Loading' }, { value: 'skeleton', label: 'Skeleton' }, { value: 'error', label: 'Erro' }]} /></div>
        <div className="state-preview-stage" role="tabpanel" id={statesPanelId} aria-labelledby={`${statesPanelId}-tab-${preview}`}>
          {preview === 'empty' && <EmptyState title={'O pr\u00f3ximo passo come\u00e7a aqui'} description={'Ainda n\u00e3o h\u00e1 itens neste espa\u00e7o. Este \u00e9 um exemplo de estado vazio.'}
            action={<Button variant="secondary" onClick={() => toast({ title: 'Exemplo de a\u00e7\u00e3o', description: 'O estado vazio pode orientar o pr\u00f3ximo passo do usu\u00e1rio.' })}>Experimentar a&ccedil;&atilde;o<ArrowRight size={15} /></Button>} />}
          {preview === 'loading' && <Loading label={'Preparando a experi\u00eancia...'} />}
          {preview === 'skeleton' && <div className="skeleton-demo" role="status" aria-label="Exemplo de conteudo carregando"><div className="skeleton-demo-header"><Skeleton className="skeleton-avatar" /><div><Skeleton style={{ width: '60%', height: 13 }} /><Skeleton style={{ width: '40%', height: 10, marginTop: 10 }} /></div></div>{[0, 1, 2].map((item) => <Skeleton key={item} style={{ height: 40, width: `${100 - item * 8}%`, marginTop: 16 }} />)}<span className="sr-only">Carregando conte&uacute;do</span></div>}
          {preview === 'error' && <ErrorState description={'Esta \u00e9 uma demonstra\u00e7\u00e3o de erro. Nenhum servi\u00e7o foi acessado.'} onRetry={() => {
            setPreview('empty'); toast({ title: 'Demonstra\u00e7\u00e3o recuperada', description: 'A interface voltou ao estado vazio.' });
          }} />}
        </div>
        <p className="local-data-note"><Info size={14} />Demonstra&ccedil;&otilde;es visuais. Sem consultas a banco de dados ou servi&ccedil;os externos.</p>
      </>}
    </div>
    <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Um modal. Muitas possibilidades."
      description={'Formul\u00e1rios e detalhes com foco no que importa.'}
      footer={<><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button><Button type="submit" form="demo-modal-form">Exibir mensagem</Button></>}>
      <form id="demo-modal-form" onSubmit={sendMessage} className="demo-form" noValidate>
        <label htmlFor="demo-message">Sua mensagem</label>
        <input id="demo-message" data-autofocus value={message} maxLength={150} onChange={(event) => { setMessage(event.target.value); setMessageError(false); }}
          placeholder="Escreva algo para testar o toast..." aria-invalid={messageError} aria-describedby={messageError ? 'demo-message-error' : 'demo-message-hint'} />
        {messageError ? <span id="demo-message-error" className="field-error" role="alert">Escreva uma mensagem para continuar.</span>
          : <span id="demo-message-hint" className="field-hint">A mensagem n&atilde;o &eacute; enviada para nenhum servi&ccedil;o.</span>}
      </form>
    </Modal>
    <ConfirmDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title={'Deseja confirmar esta a\u00e7\u00e3o?'}
      description={'Este dialog demonstra uma confirma\u00e7\u00e3o acess\u00edvel. Nenhum dado ser\u00e1 alterado ou exclu\u00eddo.'} confirmLabel="Sim, confirmar"
      onConfirm={() => toast({ title: 'A\u00e7\u00e3o confirmada', description: 'O dialog foi conclu\u00eddo com sucesso.' })} />
  </>;
}