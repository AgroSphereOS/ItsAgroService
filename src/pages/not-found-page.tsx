import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { BrandMark } from '../components/brand';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return <section className="not-found-page"><BrandMark /><span className="not-found-code" aria-hidden="true">404</span>
    <span className="eyebrow">FORA DA ROTA</span><h1>Este caminho ainda n&atilde;o existe.</h1>
    <p>A p&aacute;gina que voc&ecirc; procura n&atilde;o foi encontrada.<br />Vamos voltar ao seu ponto de partida?</p>
    <div className="not-found-actions"><Button onClick={() => navigate('/')}>Voltar ao workspace<ArrowRight size={16} /></Button><Button variant="ghost" onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/')}><ArrowLeft size={15} />P&aacute;gina anterior</Button></div>
  </section>;
}