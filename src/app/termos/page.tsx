import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Termos",
};

export default function TermosPage() {
  return (
    <div className="page-shell py-10 sm:py-12 min-w-0">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-ink/10 p-8 sm:p-10 shadow-sm space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
            Regras da comunidade
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
            Termos de Uso — Me Testa
          </h1>
          <p className="text-ink/70 mt-3 leading-relaxed">
            O <strong>Me Testa (metesta)</strong> é uma comunidade aberta para conectar pessoas reais e negócios que
            querem <strong>demonstrar talentos e serviços na prática</strong> ou{" "}
            <strong>validar ideias, projetos e fluxos</strong> por meio de trocas voluntárias.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink">1. Como funciona a participação</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-ink/75 leading-relaxed">
            <li>
              <strong>Demonstrações, serviços e validações voluntárias:</strong> As entregas de demonstração, serviços
              práticos e testes combinados na plataforma têm caráter voluntário, sem cobrança obrigatória pelo escopo
              combinado.
            </li>
            <li>
              <strong>Sem vínculo empregatício ou societário:</strong> O uso do Me Testa não cria relação de emprego,
              subordinação, sociedade, agência ou obrigação trabalhista entre os participantes nem com a plataforma.
            </li>
            <li>
              <strong>Gratificação voluntária e TestaCoins:</strong> Os <strong>TestaCoins (TC)</strong> são créditos
              internos de reciprocidade da comunidade, sem valor monetário e sem conversão automática em dinheiro.
              Qualquer gratificação financeira fora dos TC é 100% espontânea e opcional, nunca exigida como pagamento
              ou gratificação obrigatória.
            </li>
            <li>
              <strong>Propostas futuras são livres:</strong> Contratações, serviços remunerados ou parcerias podem
              surgir por interesse mútuo após uma boa troca, mas não são garantidos nem intermediados pela plataforma.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink">2. Segurança, confidencialidade e propriedade intelectual</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-ink/75 leading-relaxed">
            <li>
              <strong>Proteja seus dados:</strong> Não compartilhe senhas, chaves de API, dados bancários, documentos
              pessoais ou informações sigilosas durante demonstrações, serviços ou validações.
            </li>
            <li>
              <strong>Direitos sobre o que você cria:</strong> Cada participante continua dono das ideias, serviços,
              códigos, arquivos e materiais que publicar, prestar ou testar. Ao enviar feedbacks, serviços de
              demonstração ou validações, você autoriza apenas o uso necessário para aquele combinado, salvo acordo
              diferente entre as partes.
            </li>
            <li>
              <strong>Desafios e entregas:</strong> Quem publica um Desafio Real ou recebe uma entrega só pode usá-la
              comercialmente depois que a troca for concluída pelas duas partes, com os TestaCoins liberados. Antes
              disso, a entrega continua sendo de quem a fez.
            </li>
            <li>
              <strong>Só pessoas reais e elegibilidade:</strong> O acesso é para pessoas com capacidade legal (maiores de
              18 anos ou devidamente representadas/assistidas na forma da lei). Não é permitido cadastrar robôs
              (bots) como usuários, criar perfis falsos, burlar o sistema ou usar a plataforma para spam.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink">3. Responsabilidade da plataforma e dos participantes</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-ink/75 leading-relaxed">
            <li>
              <strong>Papel de vitrine e conexão:</strong> O Me Testa facilita o encontro e o registro do acordo, mas
              não garante a qualidade das entregas, o cumprimento dos combinados entre usuários nem resultados
              comerciais.
            </li>
            <li>
              <strong>Compromisso com informações e acordos:</strong> Ao aceitar esta política, o usuário declara que as
              informações fornecidas são verdadeiras e assume integral responsabilidade pelos dados que compartilha,
              pelo respeito a direitos de terceiros e pelo cumprimento dos acordos combinados com outros
              participantes.
            </li>
            <li>
              <strong>Avaliações, verificação e moderação:</strong> Avaliações devem ser honestas e baseadas em
              experiências reais. Podemos solicitar confirmação de identidade/documentos e suspender ou remover contas,
              avaliações ou publicações que violem estas regras ou coloquem a comunidade em risco.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg text-ink">4. Privacidade, Lista VIP (LGPD) e atualizações</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-ink/75 leading-relaxed">
            <li>
              <strong>Uso de dados:</strong> Coletamos apenas os dados necessários para operar seu perfil, registrar
              trocas e enviar comunicações sobre o lançamento e novidades (incluindo os cadastros da Lista VIP na tabela{" "}
              <code>lista_espera</code>), nos termos da LGPD (Lei nº 13.709/2018).
            </li>
            <li>
              <strong>Seus direitos e canal de contato:</strong> Você pode solicitar a atualização, correção ou
              exclusão dos seus dados a qualquer momento pelos canais oficiais do <strong>Me Testa</strong>.
            </li>
            <li>
              <strong>Evolução das regras:</strong> Estes termos podem ser atualizados conforme a plataforma evolui, com
              aviso visível na própria aplicação.
            </li>
          </ul>
        </section>

        <div className="pt-4 border-t border-ink/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-ink/55">
            Ao publicar oportunidades ou propor conexões, você declara que leu, concordou e assume responsabilidade
            pelas informações compartilhadas e pelos acordos firmados na plataforma.
          </p>
          <Link href="/" className="btn-secondary text-xs whitespace-nowrap">
            Voltar para a Vitrine
          </Link>
        </div>
      </div>
    </div>
  );
}
