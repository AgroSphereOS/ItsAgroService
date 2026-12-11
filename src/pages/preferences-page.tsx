import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Check, CheckCheck, Monitor, Moon, RotateCcw, ShieldCheck, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeading } from '../components/ui/page-heading';
import { Button } from '../components/ui/button';
import { Toggle } from '../components/ui/toggle';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { useTheme } from '../providers/theme-provider';
import { useWorkspace } from '../providers/workspace-provider';
import { useToast } from '../providers/toast-provider';
import type { ThemeMode } from '../types/platform';
import { cn } from '../utils/cn';

type PreferencesTab = 'appearance' | 'workspace' | 'notifications';
const themes: { value: ThemeMode; label: string; description: string; icon: typeof Moon }[] = [
  { value: 'dark', label: 'Escuro', description: 'Foco e conforto visual.', icon: Moon },
  { value: 'light', label: 'Claro', description: 'Leveza em cada detalhe.', icon: Sun },
  { value: 'system', label: 'Sistema', description: 'Acompanha seu dispositivo.', icon: Monitor },
];

export default function PreferencesPage({ view = 'appearance' }: { view?: PreferencesTab }) {
  const { theme, setTheme } = useTheme();
  const { preferences, updatePreferences, resetPreferences, resetSteps, completeStep } = useWorkspace();
  const { toast } = useToast();
  const navigate = useNavigate();
  const tab = view;
  const [name, setName] = useState(preferences.workspaceName);
  const [nameError, setNameError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => { setName(preferences.workspaceName); }, [preferences.workspaceName]);

  const saveWorkspace = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (name.trim().length < 2 || name.trim().length > 40) {
      setNameError('Use um nome entre 2 e 40 caracteres.'); return;
    }
    updatePreferences({ workspaceName: name.trim() }); completeStep('preferences'); setNameError('');
    toast({ title: 'Workspace atualizado', description: 'O novo nome foi salvo neste navegador.' });
  };

  return <>
    <PageHeading title={'Prefer\u00eancias'} description={'Uma experi\u00eancia que funciona do seu jeito.'}
      action={<span className="foundation-label"><ShieldCheck size={15} />Salvo neste navegador</span>} />
    <div className="preferences-content">
      {tab === 'appearance' && <>
        <section className="theme-section"><div className="section-heading"><h2>Seu tema. Seu jeito de trabalhar.</h2><p>Escolha a apar&ecirc;ncia que combina com seu momento.</p></div>
          <div className="theme-options" role="radiogroup" aria-label="Tema da plataforma">
            {themes.map((option) => <label key={option.value} className={cn('theme-choice', theme === option.value && 'theme-choice-selected')}>
              <input className="sr-only" type="radio" name="platform-theme" value={option.value} checked={theme === option.value} onChange={() => {
                setTheme(option.value); completeStep('preferences');
              }} />
              <div className={`theme-window theme-window-${option.value}`} aria-hidden="true"><div className="theme-window-sidebar"><span /><span /><span /></div><div className="theme-window-main"><div className="theme-window-header" /><div className="theme-window-title" /><div className="theme-window-line" /><div className="theme-window-blocks"><span /><span /><span /></div></div></div>
              <div className="theme-choice-label"><option.icon size={17} strokeWidth={1.6} /><strong>{option.label}</strong><span className="theme-radio">{theme === option.value && <Check size={12} />}</span></div>
              <p>{option.description}</p>
            </label>)}
          </div>
        </section>
        <section className="settings-section"><div className="section-heading"><h2>Conforto, em cada intera&ccedil;&atilde;o.</h2><p>Pequenos ajustes para uma experi&ecirc;ncia mais sua.</p></div>
          <div className="setting-row"><div><label htmlFor="compact-navigation">Navega&ccedil;&atilde;o compacta</label><p>Recolha a sidebar e ganhe mais espa&ccedil;o para o conte&uacute;do.</p></div><Toggle id="compact-navigation" label="Navegacao compacta" checked={preferences.compactNavigation} onChange={(checked) => { updatePreferences({ compactNavigation: checked }); completeStep('preferences'); }} /></div>
          <div className="setting-row"><div><label htmlFor="reduced-motion">Reduzir movimento</label><p>Prefira transi&ccedil;&otilde;es discretas. A configura&ccedil;&atilde;o do dispositivo tamb&eacute;m &eacute; respeitada.</p></div><Toggle id="reduced-motion" label="Reduzir movimento" checked={preferences.reducedMotion} onChange={(checked) => { updatePreferences({ reducedMotion: checked }); completeStep('preferences'); }} /></div>
        </section>
        <p className="auto-save-note"><CheckCheck size={15} />As altera&ccedil;&otilde;es de apar&ecirc;ncia s&atilde;o salvas automaticamente.</p>
      </>}
      {tab === 'workspace' && <>
        <section className="workspace-settings-section"><div className="section-heading"><h2>Um espa&ccedil;o com a sua identidade.</h2><p>O nome ajuda a identificar seu ambiente na plataforma.</p></div>
          <form className="workspace-form" onSubmit={saveWorkspace} noValidate><label htmlFor="workspace-name">Nome do workspace</label>
            <input id="workspace-name" value={name} maxLength={40} onChange={(event) => { setName(event.target.value); setNameError(''); }} aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'workspace-name-error' : 'workspace-name-hint'} />
            {nameError ? <span className="field-error" id="workspace-name-error" role="alert">{nameError}</span> : <span className="field-hint" id="workspace-name-hint">Entre 2 e 40 caracteres. Este nome n&atilde;o representa um cadastro empresarial.</span>}
            <Button type="submit" className="workspace-save">Salvar nome<Check size={16} /></Button>
          </form>
        </section>
        <section className="workspace-scope-section"><div className="section-heading"><h2>Transpar&ecirc;ncia desde a funda&ccedil;&atilde;o.</h2><p>Saiba exatamente o que est&aacute; conectado nesta vers&atilde;o.</p></div>
          <dl className="workspace-scope-list"><div><dt>Ambiente</dt><dd>Workspace local</dd></div><div><dt>Armazenamento</dt><dd>Prefer&ecirc;ncias no navegador</dd></div><div><dt>Autentica&ccedil;&atilde;o</dt><dd>N&atilde;o implementada</dd></div><div><dt>Banco de dados</dt><dd>N&atilde;o conectado</dd></div><div><dt>M&oacute;dulos empresariais</dt><dd>Pr&oacute;ximas etapas</dd></div></dl>
        </section>
      </>}
      {tab === 'notifications' && <>
        <section className="settings-section"><div className="section-heading"><h2>O feedback certo, na medida certa.</h2><p>Escolha como a plataforma confirma suas a&ccedil;&otilde;es.</p></div>
          <div className="setting-row"><div><label htmlFor="notification-toasts">Mensagens instant&acirc;neas (toasts)</label><p>Exiba confirma&ccedil;&otilde;es e avisos breves no canto da interface.</p></div><Toggle id="notification-toasts" label="Exibir mensagens instantaneas" checked={preferences.notificationToasts} onChange={(checked) => { updatePreferences({ notificationToasts: checked }); completeStep('preferences'); }} /></div>
          <div className="notification-preferences-actions"><Button variant="secondary" disabled={!preferences.notificationToasts} onClick={() => toast({ title: 'Assim voc\u00ea recebe um feedback.', description: 'Uma mensagem clara, sem interromper seu fluxo.' })}>Testar mensagem</Button><Button variant="ghost" onClick={() => navigate('/notificacoes')}><Bell size={16} />Abrir central de notifica&ccedil;&otilde;es</Button></div>
        </section>
        <div className="external-services-note"><ShieldCheck size={22} strokeWidth={1.6} /><div><h3>Apenas o seu workspace.</h3><p>As notifica&ccedil;&otilde;es s&atilde;o locais. Nenhum canal de e-mail, WhatsApp ou servi&ccedil;o externo est&aacute; conectado.</p></div></div>
      </>}
    </div>
    <div className="preferences-reset"><div><RotateCcw size={17} /><span>Prefere come&ccedil;ar de novo?</span></div><Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>Restaurar prefer&ecirc;ncias</Button></div>
    <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} title={'Restaurar as prefer\u00eancias?'}
      description={'O tema, o nome do workspace, os ajustes de interface e os primeiros passos voltar\u00e3o ao padr\u00e3o. Suas notifica\u00e7\u00f5es n\u00e3o ser\u00e3o removidas.'} confirmLabel={'Restaurar padr\u00e3o'}
      onConfirm={() => { resetPreferences(); resetSteps(); setTheme('dark'); setNameError(''); toast({ title: 'Prefer\u00eancias restauradas', description: 'Seu workspace voltou \u00e0 configura\u00e7\u00e3o inicial.' }); }} />
  </>;
}