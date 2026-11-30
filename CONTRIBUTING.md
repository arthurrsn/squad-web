# Como contribuir

## Rodando

Requer Node 24.

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Fluxo

1. Atualize a `main` e crie uma branch dela: `feature/...`, `fix/...`, `chore/...` ou `docs/...`.
2. Commits curtos no padrão Conventional Commits: `feat(ranking): ...`, `fix(auth): ...`.
3. Antes de abrir o PR, rode o mesmo que o CI roda:

```bash
npm run lint
npm test
npm run build
```

4. Abra o PR para a `main`. O título vira o commit na `main` (squash), então siga o mesmo padrão.
5. Só faça o merge com o CI verde e depois da revisão.

## Nunca

- Push direto ou force push na `main`.
- Commitar `.env`, chaves ou senhas.
- Mudar `.github/workflows/` sem combinar antes.
