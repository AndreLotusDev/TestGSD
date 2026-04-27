# MarkNotes — Editor Markdown com Preview ao Vivo

## What This Is

MarkNotes é um editor de texto markdown pessoal baseado em browser, com preview rico em tempo real. O usuário escreve markdown no painel esquerdo e vê instantaneamente a renderização formatada no painel direito. As notas são organizadas em pastas e tags, com tudo persistido no localStorage do browser — sem backend, sem login.

## Core Value

O editor e o preview lado a lado: escrever markdown e ver imediatamente o resultado formatado, sem sair da tela.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Usuário pode criar, editar e excluir notas com conteúdo markdown
- [ ] Editor exibe o markdown bruto e preview renderizado lado a lado em tempo real
- [ ] Preview renderiza: títulos, listas, negrito, itálico, links, imagens, blocos de código com syntax highlight, tabelas
- [ ] Usuário pode criar pastas para organizar notas
- [ ] Usuário pode adicionar e filtrar notas por tags
- [ ] Todas as notas são salvas automaticamente no localStorage do browser
- [ ] Usuário pode pesquisar notas pelo título ou conteúdo
- [ ] Interface responsiva com painel lateral de navegação (lista de notas/pastas/tags)

### Out of Scope

- Import/export de arquivos (.md, PDF) — deferred, may be added later
- Autenticação / multi-usuário — uso pessoal, localStorage é suficiente
- Sincronização cloud / backend — sem servidor
- App mobile nativo — web app apenas
- Fórmulas matemáticas (LaTeX/KaTeX) — não solicitado

## Context

- Projeto pessoal, uma pessoa usando
- Armazenamento exclusivamente via localStorage do browser
- Sem requisitos de acessibilidade especiais além do padrão
- Inspiração: ferramentas como Typora, Obsidian, StackEdit — mas mais simples e focado

## Constraints

- **Tech Stack**: Angular (versão mais recente) + TypeScript — preferência explícita do usuário
- **Storage**: Browser localStorage apenas — sem banco de dados, sem backend
- **Scope**: Uso pessoal — sem autenticação, sem multi-tenancy
- **Platform**: Web app — sem desktop packaging (Electron/Tauri) por enquanto

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Angular (latest) como framework | Preferência do usuário | — Pending |
| localStorage para persistência | Uso pessoal, sem necessidade de backend | — Pending |
| Split-pane (editor + preview) | Core value do produto | — Pending |
| Sem import/export em v1 | Simplificar escopo inicial | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-24 after initialization*
