import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos",
};

export default function TermosPage() {
  return (
    <div className="page-shell py-10 sm:py-12 min-w-0">
      <article className="max-w-3xl mx-auto prose prose-slate">
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-6">
          Termos de uso — Me Testa (MVP)
        </h1>
        <div className="space-y-4 text-sm text-ink/75 leading-relaxed">
          <p>
            O Me Testa (<strong>metesta</strong>) é uma plataforma comunitária aberta para
            cadastrar o que você <strong>oferece</strong> e/ou <strong>procura</strong>, encontrar
            correspondências e conectar-se para trocas de demonstração e validação.
          </p>
          <h2 className="font-display text-xl font-bold text-ink pt-4">Natureza da participação</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              As interações são <strong>ações voluntárias de demonstração ou validação</strong>.
            </li>
            <li>
              Não há <strong>vínculo empregatício</strong> decorrente do uso da plataforma.
            </li>
            <li>
              Não há <strong>cobrança obrigatória</strong> entre as partes pelo escopo combinado na
              plataforma.
            </li>
            <li>
              Qualquer <strong>gratificação financeira</strong> é <strong>voluntária</strong> e
              espontânea — nunca deve ser tratada como “gorjeta” obrigatória ou contraprestação
              exigida pela plataforma.
            </li>
            <li>
              Propostas de emprego ou parceria comercial podem surgir após fit, mas não são
              garantidas nem impostas.
            </li>
            <li>
              Não compartilhe dados sensíveis, sigilosos ou credenciais durante testes e
              validações.
            </li>
            <li>
              A plataforma conecta <strong>pessoas reais</strong> (profissionais, criadores e
              empresas) — não bots como usuários.
            </li>
          </ul>
          <h2 className="font-display text-xl font-bold text-ink pt-4">Verificação e segurança</h2>
          <p>
            A plataforma pode solicitar verificação de perfil/documentos. Publicar oportunidades ou
            propor conexões exige aceite consciente destes termos.
          </p>
          <h2 className="font-display text-xl font-bold text-ink pt-4">Lista VIP / newsletter</h2>
          <p>
            Dados enviados para a Lista VIP são armazenados na tabela{" "}
            <code>lista_espera</code> do Supabase, para comunicação de lançamento e novidades.
          </p>
          <p className="pt-4 text-ink/50">
            Documento resumido do MVP v1 — versão jurídica completa pode ser expandida antes do
            go-live público.
          </p>
        </div>
      </article>
    </div>
  );
}
