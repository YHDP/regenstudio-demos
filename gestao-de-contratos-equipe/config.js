// Copyright 2024-2026 Regen Studio B.V.
// Licensed under PolyForm Noncommercial 1.0.0 — see LICENSE
// Gestão de Contratos (equipe): onde ficam as telas e as ações. Preenchido na entrada no ar.
// Só a chave pública (anon ou publishable) entra aqui: o acesso é decidido pelas regras do banco
// (RLS) e pelo login de cada pessoa. A chave de serviço nunca vai para o navegador; a página se
// recusa a rodar com ela.
window.GESTAO_CONFIG = Object.freeze({
  url: 'https://__PROJETO__.supabase.co',
  anonKey: '__CHAVE_PUBLICA__',
  bucket: 'gestao-paginas'
});
