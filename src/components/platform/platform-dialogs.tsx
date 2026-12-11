import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Blocks, LayoutDashboard, Monitor, Search, Sprout } from 'lucide-react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { ITSBrandMark, PoweredBy } from '../brand';
import { useWorkspace } from '../../providers/workspace-provider';
import { useToast } from '../../providers/toast-provider';
import { CLIENT_NAME, DEVELOPER_NAME, PLATFORM_VERSION } from '../../config/navigation';

const tourSteps = [
  { title: 'Cada fun\u00e7\u00e3o no seu lugar.', description: 'A IT\'S AgroService agora se organiza em seis \u00e1reas de trabalho. Escolha a finalidade da tarefa, sem decidir entre menus repetidos.', icon: LayoutDashboard },
  { title: 'Menos cliques. Mais clareza.', description: 'Navegue pela lateral ou pressione Ctrl + K (Cmd + K no Mac) para encontrar páginas e ações. Tudo parte do mesmo workspace.', icon: Search },
  { title: 'Continue de onde parou.', description: 'Os acessos recentes ficam no In\u00edcio. As fun\u00e7\u00f5es e os dados locais foram preservados, e os links antigos abrem seus novos destinos.', icon: Blocks },
];

export function IntroDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const { completeStep } = useWorkspace();
  const { toast } = useToast();
  useEffect(() => { if (open) setStep(0); }, [open]);
  const current = tourSteps[step];
  const last = step === tourSteps.length - 1;
  return <Modal open={open} onClose={onClose} title={`Bem-vindo ao ${CLIENT_NAME}`} className="intro-dialog"
    footer={<><div className="tour-progress" aria-label={`Passo ${step + 1} de 3`}>{tourSteps.map((_, index) => <span key={index} className={index <= step ? 'tour-progress-active' : ''} />)}</div>
      {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Voltar</Button>}
      <Button onClick={() => {
        if (!last) { setStep(step + 1); return; }
        completeStep('intro'); onClose(); toast({ title: 'Seu próximo ciclo começa aqui.', description: 'Explore o workspace no seu ritmo.' });
      }}>{last ? 'Começar a explorar' : 'Continuar'}<ArrowRight size={16} /></Button></>}>
    <div className="intro-mark"><ITSBrandMark /></div>
    <AnimatePresence mode="wait">
      <motion.div key={step} className="tour-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
        <span className="eyebrow">{String(step + 1).padStart(2, '0')} / PLATAFORMA IT'S AGROSERVICE</span>
        <h3>{current.title}</h3><p>{current.description}</p>
      </motion.div>
    </AnimatePresence>
    <div className="scope-note"><Sprout size={16} /><span>Sem banco de dados, autenticação ou integrações externas nesta etapa.</span></div>
    <div className="intro-dev-signature"><PoweredBy /></div>
  </Modal>;
}

export function ChangelogDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title={CLIENT_NAME}
    description={`Sistema desenvolvido pela ${DEVELOPER_NAME} · v${PLATFORM_VERSION}`}
    footer={<Button onClick={onClose}>Continuar explorando<ArrowRight size={16} /></Button>}>
    <p className="body-copy">Menos menus. Mais clareza. A nova organiza&ccedil;&atilde;o re&uacute;ne cada fun&ccedil;&atilde;o em uma &uacute;nica &aacute;rea, sem remover os recursos existentes.</p>
    <ul className="changelog-list">
      <li><Blocks size={17} /><div><strong>Uma &uacute;nica &aacute;rea financeira</strong><p>Contas, cart&otilde;es, categorias, caixa, bancos e fornecedores reunidos em Financeiro.</p></div></li>
      <li><LayoutDashboard size={17} /><div><strong>Navega&ccedil;&atilde;o por finalidade</strong><p>Gest&atilde;o, Opera&ccedil;&otilde;es, Financeiro, Pessoas e parceiros, Patrim&ocirc;nio e Relat&oacute;rios. Configura&ccedil;&otilde;es ficam separadas do trabalho di&aacute;rio.</p></div></li>
      <li><Monitor size={17} /><div><strong>Seu caminho, preservado</strong><p>Links antigos redirecionam automaticamente. A busca reconhece os nomes anteriores e mostra o destino completo.</p></div></li>
    </ul>
    <div className="intro-dev-signature"><PoweredBy /></div>
  </Modal>;
}

