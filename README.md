# EcoLevel

**Pequenas atitudes. Grandes evoluções.**

Aplicação web gamificada de sustentabilidade com autenticação, missões oficiais e pessoais, XP, grupos, desafios coletivos e uma vila virtual animada em pixel art.

## Funcionalidades

- Cadastro com confirmação de e-mail, login, proteção de páginas e saída da conta.
- Painel com nível, progresso de XP, resumo, atividades recentes e missões disponíveis.
- 15 missões oficiais em categorias e missões pessoais com criação, edição e arquivamento.
- Conclusões protegidas contra duplicação, XP transacional e limites para missões pessoais.
- Vila responsiva com três etapas visuais e prévia das etapas bloqueadas.
- Criação de grupos, entrada por código, participantes, desafios do responsável e progresso compartilhado.
- Manifesto, ícones e service worker gerado para instalação e uso offline após publicação.

## Estrutura

- `src/routes/`: páginas públicas e áreas autenticadas.
- `src/components/`: interface, formulários, pixel art e animações.
- `src/lib/ecolevel.functions.ts`: operações autenticadas do jogo.
- `src/lib/game.ts`: cálculo de nível e etapas.
- `src/styles.css`: tokens visuais e componentes do design system.
- `public/manifest.webmanifest` e `public/icons/`: instalação do app.
- `drizzle/migrations/`: histórico do schema PostgreSQL gerenciado pelo Lovable Cloud.

## Desenvolvimento

```sh
bun install
bun run dev
```

Os dados de conexão pública do Lovable Cloud estão em `.env`. Não adicione chaves privadas ao código.

## Testes

```sh
bunx vitest run src/test/game-rules.test.ts src/test/app-routing.test.tsx --maxWorkers=2
```

A verificação funcional cobriu cadastro com confirmação, login, leitura das 15 missões oficiais, criação/edição/arquivamento de missão pessoal, conclusão com XP, criação de grupo e convite, desafio coletivo, conclusão única e prévia da vila. As contas temporárias foram removidas após os testes.

## Publicação e instalação

Publique pelo Lovable. Em um dispositivo compatível, abra a versão publicada e use **Instalar app** quando o navegador oferecer a opção, ou o menu **Adicionar à tela inicial**. O service worker não é registrado no editor ou no preview; o comportamento offline deve ser validado na URL publicada. Para desativar um worker antigo durante um diagnóstico, abra a URL com `?sw=off`.
