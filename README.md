# System OMR 2 — base inicial

Projeto independente do sistema original. Front-end estático para GitHub Pages, Firebase Authentication, Firestore e Cloud Functions para o cadastro com validação da missão do Habbo.

## O que já está nesta primeira entrega
- Nova identidade visual institucional (azul-marinho, branco e dourado), responsiva e com tema escuro.
- Login com nick + senha (o e-mail sintético fica invisível ao usuário).
- Cadastro com geração de código temporário e verificação da missão no servidor.
- Perfil básico e navegação inicial para os módulos OMR.
- Regras iniciais do Firestore com bloqueio por padrão.

## Importante sobre o cadastro
A API pública do Habbo precisa estar disponível. Diferente do sistema antigo, erro/indisponibilidade da API **não** aprova o cadastro automaticamente. O código é temporário e a verificação é feita em Cloud Functions, nunca confiada ao navegador.

## Publicação
1. No Firebase Console, confirme Authentication > Sign-in method > Email/Password habilitado.
2. Configure o plano/projeto necessário para publicar Cloud Functions. O deploy de Functions pode exigir plano Blaze e faturamento habilitado. Não publique sem entender os custos.
3. Instale Node.js 20 e Firebase CLI (`npm install -g firebase-tools`).
4. No terminal, dentro desta pasta: `firebase login` e `firebase use system-omr2` (se não houver alias, `firebase use --add`).
5. `cd functions && npm install && cd ..`
6. Publique as regras e funções: `firebase deploy --only firestore:rules,functions`.
7. No Firebase Console > Authentication > Settings > Authorized domains, adicione o domínio exato do GitHub Pages, por exemplo `SEU-USUARIO.github.io`.
8. No GitHub, envie os arquivos desta pasta para o repositório `System-omr2` e ative Settings > Pages > Deploy from a branch > main > /(root).
9. Acesse `https://SEU-USUARIO.github.io/System-omr2/`.

## Segurança e administração
- Não há conta Fundador/Admin criada automaticamente pelo front-end.
- Após validar o ambiente, a conta administrativa inicial deve ser provisionada manualmente no Firebase Admin SDK por procedimento controlado, definindo `role: "admin"` no documento `users/{uid}`. Nunca permita que o navegador se conceda privilégios.
- O usuário recém-cadastrado recebe `role: "member"`. Ajuste de patente e funções deve ser feito por um painel administrativo seguro que ainda será implementado.
- As regras iniciais bloqueiam gravação direta de perfil e de desafios pelo cliente.

## Próxima fase
Migrar os módulos e dados do arquivo original para coleções específicas no Firestore. Não copie o documento global `omr_state/main` para o projeto novo sem uma rotina de migração e revisão de permissões.
